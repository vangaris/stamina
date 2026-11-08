import {
  ApiError,
  type ApiClient,
  type PushSubscriptionJson,
  type ReminderSettings,
} from '@stamina/contracts';
import { describe, expect, it } from 'vitest';
import { FAKE_VAPID_PUBLIC_KEY } from '../config.ts';
import { createServices } from '../create-services.ts';
import { ServicesMode } from '../enums/services-mode.ts';
import {
  AppErrorCode,
  exportData,
  getAccountEmail,
  getReminders,
  removePushSubscription,
  savePushSubscription,
  saveReminders,
} from '../index.ts';
import { signedUp } from '../testing/signed-up.ts';

const settingsOf = (overrides: Partial<ReminderSettings> = {}): ReminderSettings => ({
  enabled: true,
  time: '18:00',
  timeZone: 'Europe/Athens',
  email: 'ada@example.com',
  ...overrides,
});

const subscriptionOf = (overrides: Partial<PushSubscriptionJson> = {}): PushSubscriptionJson => ({
  endpoint: 'https://fcm.googleapis.com/fcm/send/abc',
  keys: { p256dh: 'BNcRdreALRFXTkOOUHK1EtK2wtaz5Ry4YfYCA_0QTpQ', auth: 'tBHItJI5svbpez7KI4CCXg' },
  ...overrides,
});

/** A signed-up person, with a switch for the network and a way to wrap the API. */
async function setup(wrapApi?: (api: ApiClient) => ApiClient) {
  const network = { online: true };
  const base = createServices({ mode: ServicesMode.Test });
  const ready = await signedUp(undefined, {
    api: wrapApi ? wrapApi(base.api) : base.api,
    auth: base.auth,
    network: { isOnline: () => network.online },
  });
  return { ...ready, network, server: base.api };
}

describe('the daily reminder through the mediator', () => {
  it('has no reminder and no device before the first save, and a key to subscribe with', async () => {
    const { mediator } = await setup();

    expect(await mediator.send(getReminders())).toEqual({
      reminder: null,
      pushSubscribed: false,
      vapidPublicKey: FAKE_VAPID_PUBLIC_KEY,
    });
  });

  it('saves the settings and reads them back; the last save wins', async () => {
    const { mediator, server } = await setup();

    const saved = await mediator.send(saveReminders(settingsOf()));
    await mediator.send(saveReminders(settingsOf({ time: '07:45', email: null })));

    expect(saved.reminder).toEqual(settingsOf());
    expect((await mediator.send(getReminders())).reminder).toEqual(
      settingsOf({ time: '07:45', email: null }),
    );
    expect((await server.getReminders()).reminder?.time).toBe('07:45');
  });

  it('registers a device, replaces it with the next one, and removes it', async () => {
    const { mediator } = await setup();

    const registered = await mediator.send(savePushSubscription(subscriptionOf()));
    await mediator.send(
      savePushSubscription(subscriptionOf({ endpoint: 'https://fcm.googleapis.com/fcm/send/def' })),
    );
    const removed = await mediator.send(removePushSubscription());

    expect(registered.pushSubscribed).toBe(true);
    expect(removed.pushSubscribed).toBe(false);
    expect((await mediator.send(getReminders())).pushSubscribed).toBe(false);
  });

  it('keeps the settings when the device is removed', async () => {
    const { mediator } = await setup();
    await mediator.send(saveReminders(settingsOf()));
    await mediator.send(savePushSubscription(subscriptionOf()));

    const removed = await mediator.send(removePushSubscription());

    expect(removed.reminder).toEqual(settingsOf());
  });

  it.each([
    ['a time off the quarter hour', settingsOf({ time: '18:10' })],
    ['a time without leading zero', settingsOf({ time: '8:00' })],
    ['an unknown time zone', settingsOf({ timeZone: 'Mars/Olympus' })],
    ['an address that is not one', settingsOf({ email: 'not-an-address' })],
  ])('refuses %s before anything is sent', async (_name, bad) => {
    const { mediator, server } = await setup();

    await expect(mediator.send(saveReminders(bad))).rejects.toMatchObject({
      code: AppErrorCode.ValidationFailed,
    });

    expect((await server.getReminders()).reminder).toBeNull();
  });

  it.each([
    ['an http endpoint', subscriptionOf({ endpoint: 'http://fcm.googleapis.com/fcm/send/abc' })],
    ['keys that are not base64url', subscriptionOf({ keys: { p256dh: 'not base64!', auth: 'x' } })],
  ])('refuses a subscription with %s before anything is sent', async (_name, bad) => {
    const { mediator, server } = await setup();

    await expect(mediator.send(savePushSubscription(bad))).rejects.toMatchObject({
      code: AppErrorCode.ValidationFailed,
    });

    expect((await server.getReminders()).pushSubscribed).toBe(false);
  });

  it('rejects Offline for every request and keeps nothing: they are never queued', async () => {
    const { mediator, network, services, server } = await setup();
    network.online = false;

    for (const request of [
      getReminders(),
      saveReminders(settingsOf()),
      savePushSubscription(subscriptionOf()),
      removePushSubscription(),
    ]) {
      await expect(mediator.send(request)).rejects.toMatchObject({ code: AppErrorCode.Offline });
    }

    expect(await services.offlineQueue.pending()).toEqual([]);
    expect(await server.getReminders()).toMatchObject({ reminder: null, pushSubscribed: false });
  });

  it('surfaces a failed save as the usual error', async () => {
    const { mediator } = await setup((api) => ({
      ...api,
      saveReminders: async () => {
        throw new ApiError(500);
      },
    }));

    await expect(mediator.send(saveReminders(settingsOf()))).rejects.toMatchObject({
      code: AppErrorCode.Unknown,
    });
  });

  it('is gone with the account', async () => {
    const { mediator, server } = await setup();
    await mediator.send(saveReminders(settingsOf()));
    await mediator.send(savePushSubscription(subscriptionOf()));

    await server.deleteAccount();

    expect(await server.getReminders()).toMatchObject({ reminder: null, pushSubscribed: false });
  });
});

describe('the sign-in address', () => {
  it('is the email the person signed in with', async () => {
    const { mediator } = await setup();

    expect(await mediator.send(getAccountEmail())).toBe('ada@example.com');
  });
});

describe('the data export', () => {
  it('has no reminder before the first save', async () => {
    const { mediator } = await setup();

    expect((await mediator.send(exportData())).reminder).toBeNull();
  });

  it('lists the reminder and whether a device is registered, never the keys', async () => {
    const { mediator } = await setup();
    await mediator.send(saveReminders(settingsOf()));
    await mediator.send(savePushSubscription(subscriptionOf()));

    const { reminder } = await mediator.send(exportData());

    expect(reminder).toEqual({ ...settingsOf(), pushSubscribed: true });
  });
});
