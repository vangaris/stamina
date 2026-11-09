import {
  AppError,
  AppErrorCode,
  getSafety,
  SafetyStatus,
  withdrawConsent,
} from '@stamina/app-core';
import { ConsentPurpose } from '@stamina/domain';
import { computed, ref } from 'vue';
import { RoutePath } from '../../../enums/route-path.ts';
import { useMediator } from '../../../mediator.ts';
import { SafetyPhase, useDataRights } from '../../safety/index.ts';
import { YourDataView } from '../enums/your-data-view.ts';
import type { UseYourDataOptions } from '../types.ts';
import { toOverviewCopy } from '../utils/to-overview-copy.ts';

/**
 * The Your data screen: export everything (JSON and a Logs CSV), take the health-data consent
 * back, or delete everything, each as easy as the consent was to give. Withdrawing asks first,
 * then Stamina stops using the health data and the screen offers the export and then the deletion
 * (and a way to consent again). Reachable without health-data consent, so a person who withdrew
 * can still take their data with them. Never logs the data it handles.
 */
export function useYourData(options: UseYourDataOptions) {
  const mediator = options.mediator ?? useMediator();
  const rights = useDataRights({ ...options, mediator });

  const phase = ref(SafetyPhase.Loading);
  const view = ref(YourDataView.Overview);
  const consentActive = ref(true);
  const justWithdrew = ref(false);
  const overviewCopy = computed(() => toOverviewCopy(consentActive.value));

  /** Learns whether the health-data consent is in force; a failed read shows a retry. */
  async function load() {
    phase.value = SafetyPhase.Loading;
    try {
      const state = await mediator.send(getSafety());
      consentActive.value =
        state.status !== SafetyStatus.ProfileNeeded &&
        !(
          state.status === SafetyStatus.ConsentNeeded &&
          state.missing.includes(ConsentPurpose.HealthData)
        );
      phase.value = SafetyPhase.Ready;
    } catch (error) {
      if (error instanceof AppError && error.code === AppErrorCode.Unauthorized) {
        return options.onNavigate(RoutePath.Start);
      }
      phase.value = SafetyPhase.Failed;
    }
  }

  function show(next: YourDataView) {
    rights.reset();
    view.value = next;
  }

  const confirmWithdraw = () =>
    rights.run(async () => {
      await mediator.send(withdrawConsent({ purpose: ConsentPurpose.HealthData }));
      consentActive.value = false;
      justWithdrew.value = true;
      view.value = YourDataView.Overview;
    });

  return {
    phase,
    view,
    consentActive,
    overviewCopy,
    justWithdrew,
    errorKey: rights.errorKey,
    exported: rights.exported,
    busy: rights.busy,
    load,
    exportMyData: rights.exportMyData,
    askToWithdraw: () => show(YourDataView.ConfirmWithdraw),
    keepConsent: () => show(YourDataView.Overview),
    confirmWithdraw,
    askToDelete: () => show(YourDataView.ConfirmDelete),
    keepData: () => show(YourDataView.Overview),
    confirmDelete: rights.deleteEverything,
    giveConsent: () => options.onNavigate(RoutePath.Consent),
  };
}
