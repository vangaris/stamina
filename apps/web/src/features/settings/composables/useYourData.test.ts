import { AppError, AppErrorCode } from '@stamina/app-core';
import { ApiError, HttpStatus } from '@stamina/contracts';
import { ConsentPurpose } from '@stamina/domain';
import { describe, expect, it, vi } from 'vitest';
import { RoutePath } from '../../../enums/route-path.ts';
import { DataRightsMessageKey, SafetyPhase } from '../../safety/index.ts';
import { YourDataMessageKey } from '../enums/your-data-message-key.ts';
import { YourDataView } from '../enums/your-data-view.ts';
import { setupYourData } from '../testing/setup-your-data.ts';
import type { SetupYourDataOptions } from '../types.ts';
import { useYourData } from './useYourData.ts';

async function setup(options: SetupYourDataOptions = {}) {
  const { mediator, services } = await setupYourData(options);
  const onNavigate = vi.fn();
  const save = vi.fn();
  const unsubscribePush = vi.fn(() => Promise.resolve(true));
  const flow = useYourData({ onNavigate, mediator, save, unsubscribePush });
  return { flow, onNavigate, save, services, unsubscribePush };
}

describe('useYourData: arriving', () => {
  it('shows the overview with consent in force for a cleared person', async () => {
    const { flow } = await setup();

    await flow.load();

    expect(flow.phase.value).toBe(SafetyPhase.Ready);
    expect(flow.view.value).toBe(YourDataView.Overview);
    expect(flow.consentActive.value).toBe(true);
    expect(flow.justWithdrew.value).toBe(false);
    expect(flow.overviewCopy.value.titleKey).toBe(YourDataMessageKey.Title);
  });

  it('shows consent switched off for a person who withdrew earlier, without the withdrawn note', async () => {
    const { flow, services } = await setup();
    await services.api.withdrawConsent({ purpose: ConsentPurpose.HealthData });

    await flow.load();

    expect(flow.phase.value).toBe(SafetyPhase.Ready);
    expect(flow.consentActive.value).toBe(false);
    expect(flow.justWithdrew.value).toBe(false);
    expect(flow.overviewCopy.value.titleKey).toBe(YourDataMessageKey.OffTitle);
  });

  it('sends a signed-out person to the start', async () => {
    const { flow, onNavigate } = await setup({ signedIn: false });

    await flow.load();

    expect(onNavigate).toHaveBeenCalledExactlyOnceWith(RoutePath.Start);
  });

  it('offers a retry when the state cannot be read', async () => {
    const { flow, onNavigate } = await setup({
      api: () => ({
        getSafety: () => Promise.reject(new ApiError(HttpStatus.InternalServerError)),
      }),
    });

    await flow.load();

    expect(flow.phase.value).toBe(SafetyPhase.Failed);
    expect(onNavigate).not.toHaveBeenCalled();
  });
});

describe('useYourData: export', () => {
  it('downloads the JSON and the CSV, also when consent was withdrawn', async () => {
    const { flow, save, services } = await setup();
    await services.api.withdrawConsent({ purpose: ConsentPurpose.HealthData });
    await flow.load();

    await flow.exportMyData();

    expect(save).toHaveBeenCalledTimes(2);
    expect(flow.exported.value).toBe(true);
  });
});

describe('useYourData: withdrawing consent', () => {
  it('asks first, and keeping the consent changes nothing', async () => {
    const { flow, services } = await setup();
    await flow.load();

    flow.askToWithdraw();
    expect(flow.view.value).toBe(YourDataView.ConfirmWithdraw);
    flow.keepConsent();

    expect(flow.view.value).toBe(YourDataView.Overview);
    expect(flow.consentActive.value).toBe(true);
    expect((await services.api.getSafety()).granted).toContain(ConsentPurpose.HealthData);
  });

  it('takes the consent back, then offers the export and the deletion on the overview', async () => {
    const { flow, services } = await setup();
    await flow.load();
    flow.askToWithdraw();

    await flow.confirmWithdraw();

    expect(flow.view.value).toBe(YourDataView.Overview);
    expect(flow.consentActive.value).toBe(false);
    expect(flow.justWithdrew.value).toBe(true);
    expect((await services.api.getSafety()).granted).not.toContain(ConsentPurpose.HealthData);
    expect((await services.api.exportData()).consents).toContainEqual(
      expect.objectContaining({
        purpose: ConsentPurpose.HealthData,
        withdrawnAt: expect.any(String),
      }),
    );
  });

  it('stays on the confirmation with a message when the server cannot be reached', async () => {
    const { flow } = await setup({
      api: () => ({ withdrawConsent: () => Promise.reject(new AppError(AppErrorCode.Offline)) }),
    });
    await flow.load();
    flow.askToWithdraw();

    await flow.confirmWithdraw();

    expect(flow.view.value).toBe(YourDataView.ConfirmWithdraw);
    expect(flow.errorKey.value).toBe(DataRightsMessageKey.Offline);
    expect(flow.consentActive.value).toBe(true);
    expect(flow.justWithdrew.value).toBe(false);
  });

  it('goes to the consent screen to give consent again', async () => {
    const { flow, onNavigate } = await setup();

    flow.giveConsent();

    expect(onNavigate).toHaveBeenCalledExactlyOnceWith(RoutePath.Consent);
  });
});

describe('useYourData: deleting', () => {
  it('asks first, and keeping the data goes back to the overview', async () => {
    const { flow, services } = await setup();
    await flow.load();

    flow.askToDelete();
    expect(flow.view.value).toBe(YourDataView.ConfirmDelete);
    flow.keepData();

    expect(flow.view.value).toBe(YourDataView.Overview);
    expect((await services.api.exportData()).profile).not.toBeNull();
  });

  it('deletes everything, signs out and goes to the start', async () => {
    const { flow, onNavigate, services, unsubscribePush } = await setup();
    await flow.load();
    flow.askToDelete();

    await flow.confirmDelete();

    expect(onNavigate).toHaveBeenCalledExactlyOnceWith(RoutePath.Start);
    expect(unsubscribePush).toHaveBeenCalledTimes(1);
    expect(await services.auth.getSession()).toBeUndefined();
  });

  it('stays on the confirmation with a message when deleting fails', async () => {
    const { flow, onNavigate } = await setup({
      api: () => ({
        deleteAccount: () => Promise.reject(new ApiError(HttpStatus.InternalServerError)),
      }),
    });
    await flow.load();
    flow.askToDelete();

    await flow.confirmDelete();

    expect(flow.view.value).toBe(YourDataView.ConfirmDelete);
    expect(flow.errorKey.value).toBe(DataRightsMessageKey.Unknown);
    expect(onNavigate).not.toHaveBeenCalled();
  });
});
