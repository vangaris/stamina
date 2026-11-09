import { AppError, AppErrorCode } from '@stamina/app-core';
import { ApiError, HttpStatus } from '@stamina/contracts';
import { ConsentPurpose } from '@stamina/domain';
import { describe, expect, it, vi } from 'vitest';
import { RoutePath } from '../../../enums/route-path.ts';
import { EXPORT_CSV_FILE, EXPORT_JSON_FILE } from '../config.ts';
import { DataRightsMessageKey } from '../enums/data-rights-message-key.ts';
import {
  grantBothConsents,
  setupSafety,
  type SetupSafetyOptions,
} from '../testing/setup-safety.ts';
import { useDataRights } from './useDataRights.ts';

async function setup(options: SetupSafetyOptions = {}) {
  const { mediator, services } = await setupSafety(options);
  if (options.signedIn !== false) await grantBothConsents(services);
  const onNavigate = vi.fn();
  const save = vi.fn();
  const unsubscribePush = vi.fn(() => Promise.resolve(true));
  const rights = useDataRights({ mediator, onNavigate, save, unsubscribePush });
  return { rights, onNavigate, save, services, unsubscribePush };
}

describe('useDataRights: export', () => {
  it('hands over the JSON of everything, then the Logs CSV, and says so', async () => {
    const { rights, save } = await setup();

    await rights.exportMyData();

    expect(save).toHaveBeenCalledTimes(2);
    const [json] = save.mock.calls[0]!;
    expect(json).toMatchObject(EXPORT_JSON_FILE);
    expect(JSON.parse(json.content)).toMatchObject({
      profile: expect.objectContaining({ country: 'GR' }),
      consents: expect.arrayContaining([
        expect.objectContaining({ purpose: ConsentPurpose.HealthData }),
      ]),
    });
    expect(save.mock.calls[1]![0]).toMatchObject(EXPORT_CSV_FILE);
    expect(rights.exported.value).toBe(true);
    expect(rights.busy.value).toBe(false);
  });

  it('works for a person whose health-data consent was withdrawn', async () => {
    const { rights, save, services } = await setup();
    await services.api.withdrawConsent({ purpose: ConsentPurpose.HealthData });

    await rights.exportMyData();

    expect(save).toHaveBeenCalledTimes(2);
    expect(JSON.parse(save.mock.calls[0]![0].content).consents).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          purpose: ConsentPurpose.HealthData,
          withdrawnAt: expect.any(String),
        }),
      ]),
    );
  });

  it('shows the general message when the data cannot be fetched, and saves nothing', async () => {
    const { rights, save, onNavigate } = await setup({
      api: () => ({ exportData: () => Promise.reject(new ApiError(0)) }),
    });

    await rights.exportMyData();

    expect(rights.errorKey.value).toBe(DataRightsMessageKey.Unknown);
    expect(rights.exported.value).toBe(false);
    expect(save).not.toHaveBeenCalled();
    expect(onNavigate).not.toHaveBeenCalled();
  });

  it('sends a signed-out person to the start', async () => {
    const { rights, onNavigate } = await setup({
      api: () => ({ exportData: () => Promise.reject(new ApiError(HttpStatus.Unauthorized)) }),
    });

    await rights.exportMyData();

    expect(onNavigate).toHaveBeenCalledExactlyOnceWith(RoutePath.Start);
  });

  it('reset forgets the note and the message', async () => {
    const { rights } = await setup();
    await rights.exportMyData();

    rights.reset();

    expect(rights.exported.value).toBe(false);
    expect(rights.errorKey.value).toBeUndefined();
  });
});

describe('useDataRights: delete and sign out', () => {
  it('deletes everything, signs out, ends the push subscription and goes to the start', async () => {
    const { rights, onNavigate, services, unsubscribePush } = await setup();

    await rights.deleteEverything();

    expect(onNavigate).toHaveBeenCalledExactlyOnceWith(RoutePath.Start);
    expect(unsubscribePush).toHaveBeenCalledTimes(1);
    expect(await services.auth.getSession()).toBeUndefined();
  });

  it('still goes to the start when signing out or the push subscription fails after the delete', async () => {
    const { rights, onNavigate, unsubscribePush } = await setup();
    unsubscribePush.mockRejectedValue(new Error('refused'));

    await rights.deleteEverything();

    expect(onNavigate).toHaveBeenCalledExactlyOnceWith(RoutePath.Start);
  });

  it('stays put with a message when the delete fails, and signs nobody out', async () => {
    const { rights, onNavigate, services } = await setup({
      api: () => ({
        deleteAccount: () => Promise.reject(new ApiError(HttpStatus.InternalServerError)),
      }),
    });

    await rights.deleteEverything();

    expect(rights.errorKey.value).toBe(DataRightsMessageKey.Unknown);
    expect(onNavigate).not.toHaveBeenCalled();
    expect(await services.auth.getSession()).toBeDefined();
    expect(rights.busy.value).toBe(false);
  });

  it('signs out and goes to the start', async () => {
    const { rights, onNavigate, services, unsubscribePush } = await setup();

    await rights.leave();

    expect(onNavigate).toHaveBeenCalledExactlyOnceWith(RoutePath.Start);
    expect(unsubscribePush).toHaveBeenCalledTimes(1);
    expect(await services.auth.getSession()).toBeUndefined();
  });

  it('ignores a second tap while one is running', async () => {
    const { rights, save } = await setup();

    await Promise.all([rights.exportMyData(), rights.exportMyData()]);

    expect(save).toHaveBeenCalledTimes(2);
  });

  it('shows the offline message when the app is offline', async () => {
    const { rights, onNavigate } = await setup({
      api: () => ({
        deleteAccount: () => Promise.reject(new AppError(AppErrorCode.Offline)),
      }),
    });

    await rights.deleteEverything();

    expect(rights.errorKey.value).toBe(DataRightsMessageKey.Offline);
    expect(onNavigate).not.toHaveBeenCalled();
  });
});
