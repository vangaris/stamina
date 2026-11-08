import { AppError, AppErrorCode, RequestType } from '@stamina/app-core';
import { describe, expect, it } from 'vitest';
import { RoutePath } from '../../../enums/route-path.ts';
import { DEFAULT_REMINDER_TIME } from '../config.ts';
import { NotificationPermissionState } from '../enums/notification-permission-state.ts';
import { ReminderMessageKey } from '../enums/reminder-message-key.ts';
import { ReminderStatus } from '../enums/reminder-status.ts';
import { makeSettings, VAPID_PUBLIC_KEY } from '../testing/create-mock-mediator.ts';
import { FAKE_SUBSCRIPTION_JSON, IPHONE_USER_AGENT } from '../testing/make-device-host.ts';
import { DEVICE_TIME_ZONE, setupReminderSettings } from '../testing/setup-reminder-settings.ts';
import { urlBase64ToUint8Array } from '../utils/url-base64-to-uint8-array.ts';

async function loaded(setup = setupReminderSettings()) {
  await setup.flow.load();
  return setup;
}

describe('loading', () => {
  it('starts with the reminder off at the default time and the signed-in email', async () => {
    const { flow } = await loaded();

    expect(flow.status.value).toBe(ReminderStatus.Ready);
    expect(flow.enabled.value).toBe(false);
    expect(flow.time.value).toBe(DEFAULT_REMINDER_TIME);
    expect(flow.email.value).toBe('ada@example.com');
    expect(flow.notificationsOnHere.value).toBe(false);
    expect(flow.notificationsOnElsewhere.value).toBe(false);
  });

  it('shows the saved reminder instead of the defaults, including no email', async () => {
    const setup = setupReminderSettings();
    setup.state.reminder = makeSettings({ time: '06:45', email: null });
    setup.state.pushSubscribed = true;

    const { flow } = await loaded(setup);

    expect(flow.enabled.value).toBe(true);
    expect(flow.time.value).toBe('06:45');
    expect(flow.email.value).toBe('');
  });

  it('leaves the email empty when the sign-in address cannot be read', async () => {
    const setup = setupReminderSettings();
    setup.state.errors.set(RequestType.GetAccountEmail, new AppError(AppErrorCode.Offline));

    const { flow } = await loaded(setup);

    expect(flow.status.value).toBe(ReminderStatus.Ready);
    expect(flow.email.value).toBe('');
  });

  it('fails when the reminder cannot be read', async () => {
    const setup = setupReminderSettings();
    setup.state.errors.set(RequestType.GetReminders, new AppError(AppErrorCode.Offline));

    const { flow, onNavigate } = await loaded(setup);

    expect(flow.status.value).toBe(ReminderStatus.LoadFailed);
    expect(onNavigate).not.toHaveBeenCalled();
  });

  it('sends a signed-out person to sign in', async () => {
    const setup = setupReminderSettings();
    setup.state.errors.set(RequestType.GetReminders, new AppError(AppErrorCode.Unauthorized));

    await loaded(setup);

    expect(setup.onNavigate).toHaveBeenCalledWith(RoutePath.Start);
  });

  it('lists every quarter hour as a time to choose', async () => {
    const { flow } = await loaded();

    expect(flow.timeOptions).toHaveLength(96);
    expect(flow.timeOptions[0]).toEqual({ value: '00:00', label: '00:00' });
    expect(flow.timeOptions.at(-1)).toEqual({ value: '23:45', label: '23:45' });
  });
});

describe('saving', () => {
  it('saves the choices with the phone time zone and confirms', async () => {
    const { flow, saved } = await loaded();
    flow.enabled.value = true;
    flow.time.value = '07:15';

    await flow.save();

    expect(saved).toEqual([
      { enabled: true, time: '07:15', timeZone: DEVICE_TIME_ZONE, email: 'ada@example.com' },
    ]);
    expect(flow.messageKey.value).toBe(ReminderMessageKey.Saved);
    expect(flow.isError.value).toBe(false);
    expect(flow.saving.value).toBe(false);
  });

  it('saves an empty email as none, and a typed one trimmed', async () => {
    const { flow, saved } = await loaded();
    flow.email.value = '   ';
    await flow.save();
    flow.email.value = '  grace@example.com ';
    await flow.save();

    expect(saved.map(({ email }) => email)).toEqual([null, 'grace@example.com']);
    expect(flow.email.value).toBe('grace@example.com');
  });

  it('says the address is invalid when the save is refused', async () => {
    const setup = setupReminderSettings();
    setup.state.errors.set(RequestType.SaveReminders, new AppError(AppErrorCode.ValidationFailed));
    const { flow } = await loaded(setup);
    flow.email.value = 'not-an-address';

    await flow.save();

    expect(flow.messageKey.value).toBe(ReminderMessageKey.EmailInvalid);
    expect(flow.emailErrorKey.value).toBe(ReminderMessageKey.EmailInvalid);
    expect(flow.isError.value).toBe(true);
    expect(flow.email.value).toBe('not-an-address');
  });

  it('says to get online without signal, and keeps what was typed', async () => {
    const setup = setupReminderSettings();
    setup.state.errors.set(RequestType.SaveReminders, new AppError(AppErrorCode.Offline));
    const { flow } = await loaded(setup);
    flow.time.value = '09:00';

    await flow.save();

    expect(flow.messageKey.value).toBe(ReminderMessageKey.Offline);
    expect(flow.time.value).toBe('09:00');
  });

  it('shows any other failure as the usual one', async () => {
    const setup = setupReminderSettings();
    setup.state.errors.set(RequestType.SaveReminders, new AppError(AppErrorCode.Unknown));
    const { flow } = await loaded(setup);

    await flow.save();

    expect(flow.messageKey.value).toBe(ReminderMessageKey.SaveFailed);
    expect(flow.isError.value).toBe(true);
  });

  it('sends a signed-out person to sign in', async () => {
    const setup = setupReminderSettings();
    const { flow, onNavigate } = await loaded(setup);
    setup.state.errors.set(RequestType.SaveReminders, new AppError(AppErrorCode.Unauthorized));

    await flow.save();

    expect(onNavigate).toHaveBeenCalledWith(RoutePath.Start);
  });
});

describe('notifications', () => {
  it('asks the permission, subscribes with the server key and registers this phone', async () => {
    const { flow, calls, subscriptions } = await loaded();
    expect(flow.canTurnOnNotifications.value).toBe(true);

    await flow.turnOnNotifications();

    expect(calls.permissionAsked).toBe(1);
    expect(calls.subscribed).toHaveLength(1);
    expect(subscriptions).toEqual([FAKE_SUBSCRIPTION_JSON]);
    expect(flow.notificationsOnHere.value).toBe(true);
    expect(flow.messageKey.value).toBe(ReminderMessageKey.PushOn);
    expect(flow.canTurnOnNotifications.value).toBe(false);
  });

  it('is on for this phone only when the server has a device and this browser has a subscription', async () => {
    const setup = setupReminderSettings({ subscribed: true });
    setup.state.pushSubscribed = true;

    const { flow } = await loaded(setup);

    expect(flow.notificationsOnHere.value).toBe(true);
    expect(flow.notificationsOnElsewhere.value).toBe(false);
    expect(flow.canTurnOnNotifications.value).toBe(false);
  });

  it('is on for another device when the server has one and this browser has none, and offers to move it', async () => {
    const setup = setupReminderSettings();
    setup.state.pushSubscribed = true;

    const { flow, subscriptions } = await loaded(setup);

    expect(flow.notificationsOnHere.value).toBe(false);
    expect(flow.notificationsOnElsewhere.value).toBe(true);
    expect(flow.canTurnOnNotifications.value).toBe(true);

    await flow.turnOnNotifications();

    expect(subscriptions).toEqual([FAKE_SUBSCRIPTION_JSON]);
    expect(flow.notificationsOnHere.value).toBe(true);
    expect(flow.notificationsOnElsewhere.value).toBe(false);
  });

  it('is not on for this phone when the browser has a subscription the server does not know', async () => {
    const { flow } = await loaded(setupReminderSettings({ subscribed: true }));

    expect(flow.notificationsOnHere.value).toBe(false);
    expect(flow.canTurnOnNotifications.value).toBe(true);
  });

  it('does not stay on loading when no service worker is registered', async () => {
    const { flow } = await loaded(setupReminderSettings({ registered: false }));

    expect(flow.status.value).toBe(ReminderStatus.Ready);
    expect(flow.notificationsOnHere.value).toBe(false);
  });

  it('asks nothing until turned on: loading does not ask the permission', async () => {
    const { calls } = await loaded();

    expect(calls.permissionAsked).toBe(0);
  });

  it('registers nothing when the permission is refused', async () => {
    const { flow, calls, subscriptions } = await loaded(
      setupReminderSettings({ answer: NotificationPermissionState.Denied }),
    );

    await flow.turnOnNotifications();

    expect(calls.subscribed).toEqual([]);
    expect(subscriptions).toEqual([]);
    expect(flow.notificationsOnHere.value).toBe(false);
    expect(flow.messageKey.value).toBe(ReminderMessageKey.PushDenied);
    expect(flow.isError.value).toBe(true);
  });

  it('says it failed when the browser cannot subscribe', async () => {
    const { flow, subscriptions } = await loaded(setupReminderSettings({ subscribeFails: true }));

    await flow.turnOnNotifications();

    expect(subscriptions).toEqual([]);
    expect(flow.messageKey.value).toBe(ReminderMessageKey.PushFailed);
  });

  it('says it failed when the server does not take the registration', async () => {
    const setup = setupReminderSettings();
    setup.state.errors.set(RequestType.SavePushSubscription, new AppError(AppErrorCode.Unknown));
    const { flow } = await loaded(setup);

    await flow.turnOnNotifications();

    expect(flow.notificationsOnHere.value).toBe(false);
    expect(flow.messageKey.value).toBe(ReminderMessageKey.PushFailed);
  });

  it('is not offered, and says why, on an iPhone that has not been added to the Home Screen', async () => {
    const setup = setupReminderSettings({
      userAgent: IPHONE_USER_AGENT,
      navigatorStandalone: false,
    });
    const { flow, calls } = await loaded(setup);

    await flow.turnOnNotifications();

    expect(flow.canTurnOnNotifications.value).toBe(false);
    expect(flow.pushStatusKey.value).toBe(ReminderMessageKey.PushNeedsInstall);
    expect(calls.permissionAsked).toBe(0);
  });

  it('says why when the browser has no push, or notifications are blocked', async () => {
    const unsupported = await loaded(setupReminderSettings({ pushManager: false }));
    const blocked = await loaded(
      setupReminderSettings({ permission: NotificationPermissionState.Denied }),
    );

    expect(unsupported.flow.pushStatusKey.value).toBe(ReminderMessageKey.PushUnsupported);
    expect(blocked.flow.pushStatusKey.value).toBe(ReminderMessageKey.PushBlocked);
  });

  it('is not offered when the server has no key to subscribe with', async () => {
    const setup = setupReminderSettings();
    setup.state.vapidPublicKey = null;
    const { flow, calls } = await loaded(setup);

    await flow.turnOnNotifications();

    expect(flow.canTurnOnNotifications.value).toBe(false);
    expect(flow.pushStatusKey.value).toBe(ReminderMessageKey.PushUnavailable);
    expect(calls.permissionAsked).toBe(0);
  });

  it('has nothing to say about push on a phone that can get it', async () => {
    const { flow } = await loaded();

    expect(flow.pushStatusKey.value).toBeUndefined();
  });

  it('forgets this phone when turned off, so the reminder goes by email', async () => {
    const setup = setupReminderSettings({ subscribed: true });
    setup.state.pushSubscribed = true;
    const { flow } = await loaded(setup);
    expect(flow.notificationsOnHere.value).toBe(true);

    await flow.turnOffNotifications();

    expect(flow.notificationsOnHere.value).toBe(false);
    expect(flow.messageKey.value).toBe(ReminderMessageKey.PushOff);
  });

  it('subscribes with the key the server gave', async () => {
    const { flow, calls } = await loaded();

    await flow.turnOnNotifications();

    expect(calls.subscribed[0]?.applicationServerKey).toEqual(
      urlBase64ToUint8Array(VAPID_PUBLIC_KEY),
    );
  });
});
