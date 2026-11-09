import { recordDoctorOk, SafetyStatus } from '@stamina/app-core';
import { RecordStatus } from '@stamina/contracts';
import { ReferralKind } from '@stamina/domain';
import { computed, ref } from 'vue';
import { ReferredView } from '../enums/referred-view.ts';
import type { UseReferredOptions } from '../types.ts';
import { routeAfterSafety } from '../utils/route-after-safety.ts';
import { useDataRights } from './useDataRights.ts';
import { useSafetyRoute } from './useSafetyRoute.ts';

/**
 * The Referred screen. It names no condition: the wording depends only on whether the referral
 * was for pregnancy (a doctor or midwife, and no "a doctor has said I can train"). From here a
 * person can export their data, delete everything (after a confirmation, then they are signed
 * out) or, after a general referral, state that a doctor has said they can train, which records
 * the statement and turns on Limited mode. Never logs the data it handles.
 */
export function useReferred(options: UseReferredOptions) {
  const route = useSafetyRoute(SafetyStatus.Referred, options);
  const rights = useDataRights({ ...options, mediator: route.mediator });

  const view = ref(ReferredView.Referral);

  const isPregnancy = computed(
    () =>
      route.state.value?.status === SafetyStatus.Referred &&
      route.state.value.screening.referral === ReferralKind.Pregnancy,
  );

  function askToDelete() {
    rights.reset();
    view.value = ReferredView.ConfirmDelete;
  }

  function keepData() {
    rights.reset();
    view.value = ReferredView.Referral;
  }

  const stateDoctorOk = () =>
    rights.run(async () => {
      rights.exported.value = false;
      const result = await route.mediator.send(recordDoctorOk());
      // Rejected: the server says this is not a general referral; show where the person belongs.
      if (result.status === RecordStatus.Rejected) return route.load();
      view.value = ReferredView.Limited;
    });

  /** Goes on to the Program reveal (or Today for a food-only person). */
  async function continueOn() {
    options.onNavigate(await routeAfterSafety(route.mediator));
  }

  return {
    phase: route.phase,
    view,
    isPregnancy,
    errorKey: rights.errorKey,
    exported: rights.exported,
    busy: rights.busy,
    load: route.load,
    exportMyData: rights.exportMyData,
    askToDelete,
    keepData,
    confirmDelete: rights.deleteEverything,
    stateDoctorOk,
    signOut: rights.leave,
    continueOn,
  };
}
