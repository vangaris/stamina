import { AppError, AppErrorCode, RequestType } from '@stamina/app-core';
import { describe, expect, it } from 'vitest';
import { RoutePath } from '../../../enums/route-path.ts';
import { DEFAULT_REMINDER_TIME } from '../config.ts';
import { NotificationPermissionState } from '../enums/notification-permission-state.ts';
import { ReminderMessageKey } from '../enums/reminder-message-key.ts';
import { ReminderPromptStatus } from '../enums/reminder-prompt-status.ts';
import { ReminderStorageKey } from '../enums/reminder-storage-key.ts';
import { makeSettings } from '../testing/create-mock-mediator.ts';
import { FAKE_SUBSCRIPTION_JSON, IPHONE_USER_AGENT } from '../testing/make-device-host.ts';
import { setupReminderPrompt } from '../testing/setup-reminder-prompt.ts';
import { DEVICE_TIME_ZONE } from '../testing/setup-reminder-settings.ts';

async function loaded(setup = setupReminderPrompt()) {
  await setup.flow.load();
  return setup;
}

describe('loading', () => {
  it('asks when no reminder exists and "Not now" was never chosen', async () => {
    const { flow } = await loaded();

    expect(flow.status.value).toBe(ReminderPromptStatus.Asking);
    expect(flow.asking.value).toBe(true);
  });

  it('does not ask when a reminder exists', async () => {
    const setup = setupReminderPrompt();
    setup.state.reminder = makeSettings();

    const { flow } = await loaded(setup);

    expect(flow.status.value).toBe(ReminderPromptStatus.Hidden);
  });

  it('does not ask, or even read the reminder, after "Not now"', async () => {
    const setup = setupReminderPrompt();
    setup.flow.dismiss();

    const { flow, requests } = await loaded(setup);

    expect(flow.status.value).toBe(ReminderPromptStatus.Hidden);
    expect(requests).toEqual([]);
  });

  it('does not ask when the reminder cannot be read', async () => {
    const setup = setupReminderPrompt();
    setup.state.errors.set(RequestType.GetReminders, new AppError(AppErrorCode.Offline));

    const { flow, onNavigate } = await loaded(setup);

    expect(flow.status.value).toBe(ReminderPromptStatus.Hidden);
    expect(onNavigate).not.toHaveBeenCalled();
  });

  it('sends a signed-out person to sign in', async () => {
    const setup = setupReminderPrompt();
    setup.state.errors.set(RequestType.GetReminders, new AppError(AppErrorCode.Unauthorized));

    await loaded(setup);

    expect(setup.onNavigate).toHaveBeenCalledWith(RoutePath.Start);
  });
});

describe('"Not now"', () => {
  it('hides the question and remembers it on this phone', async () => {
    const { flow, storage } = await loaded();

    flow.dismiss();

    expect(flow.status.value).toBe(ReminderPromptStatus.Hidden);
    expect(storage.data.get(ReminderStorageKey.PromptDismissed)).toBe('true');
  });
});

describe('"Yes"', () => {
  it('sets the reminder at the default time, then registers this phone for push', async () => {
    const { flow, saved, subscriptions, calls } = await loaded();

    await flow.accept();

    expect(saved).toEqual([
      {
        enabled: true,
        time: DEFAULT_REMINDER_TIME,
        timeZone: DEVICE_TIME_ZONE,
        email: 'ada@example.com',
      },
    ]);
    expect(calls.permissionAsked).toBe(1);
    expect(subscriptions).toEqual([FAKE_SUBSCRIPTION_JSON]);
    expect(flow.status.value).toBe(ReminderPromptStatus.Done);
    expect(flow.done.value).toBe(true);
    expect(flow.messageKey.value).toBe(ReminderMessageKey.PromptDonePush);
  });

  it('asks the notification permission before it sends anything to the server', async () => {
    const setup = await loaded();
    const sentBefore = setup.requests.length;
    const sentWhenAsked: number[] = [];
    const ask = setup.host.Notification!.requestPermission;
    setup.host.Notification!.requestPermission = () => {
      sentWhenAsked.push(setup.requests.length - sentBefore);
      return ask();
    };

    await setup.flow.accept();

    expect(sentWhenAsked).toEqual([0]);
  });

  it('keeps the reminder and says it goes by email when notifications are refused', async () => {
    const { flow, saved, subscriptions } = await loaded(
      setupReminderPrompt({ answer: NotificationPermissionState.Denied }),
    );

    await flow.accept();

    expect(saved).toHaveLength(1);
    expect(subscriptions).toEqual([]);
    expect(flow.status.value).toBe(ReminderPromptStatus.Done);
    expect(flow.messageKey.value).toBe(ReminderMessageKey.PromptDone);
  });

  it('keeps the reminder when the browser cannot subscribe', async () => {
    const { flow, subscriptions } = await loaded(setupReminderPrompt({ subscribeFails: true }));

    await flow.accept();

    expect(subscriptions).toEqual([]);
    expect(flow.status.value).toBe(ReminderPromptStatus.Done);
    expect(flow.messageKey.value).toBe(ReminderMessageKey.PromptDone);
  });

  it('keeps the reminder when the server does not take the registration', async () => {
    const setup = setupReminderPrompt();
    setup.state.errors.set(RequestType.SavePushSubscription, new AppError(AppErrorCode.Unknown));
    const { flow } = await loaded(setup);

    await flow.accept();

    expect(flow.status.value).toBe(ReminderPromptStatus.Done);
    expect(flow.messageKey.value).toBe(ReminderMessageKey.PromptDone);
  });

  it('never asks the permission on an iPhone that has not been added to the Home Screen', async () => {
    const { flow, saved, calls } = await loaded(
      setupReminderPrompt({ userAgent: IPHONE_USER_AGENT, navigatorStandalone: false }),
    );

    await flow.accept();

    expect(calls.permissionAsked).toBe(0);
    expect(saved).toHaveLength(1);
    expect(flow.status.value).toBe(ReminderPromptStatus.Done);
  });

  it('never asks the permission when the server has no key to subscribe with', async () => {
    const setup = setupReminderPrompt();
    setup.state.vapidPublicKey = null;
    const { flow, calls } = await loaded(setup);

    await flow.accept();

    expect(calls.permissionAsked).toBe(0);
    expect(flow.status.value).toBe(ReminderPromptStatus.Done);
  });

  it('says there is nowhere to send it when there is neither push nor an address', async () => {
    const setup = setupReminderPrompt({ answer: NotificationPermissionState.Denied });
    setup.state.accountEmail = null;
    const { flow, saved } = await loaded(setup);

    await flow.accept();

    expect(saved[0]?.email).toBeNull();
    expect(flow.messageKey.value).toBe(ReminderMessageKey.PromptNoChannel);
  });

  it('keeps the question for another try when the reminder cannot be saved', async () => {
    const setup = setupReminderPrompt();
    setup.state.errors.set(RequestType.SaveReminders, new AppError(AppErrorCode.Unknown));
    const { flow } = await loaded(setup);

    await flow.accept();

    expect(flow.status.value).toBe(ReminderPromptStatus.Failed);
    expect(flow.asking.value).toBe(true);
    expect(flow.messageKey.value).toBe(ReminderMessageKey.PromptFailed);

    setup.state.errors.clear();
    await flow.accept();

    expect(flow.status.value).toBe(ReminderPromptStatus.Done);
  });

  it('points to Settings, not to an email field, when the account address is refused', async () => {
    const setup = setupReminderPrompt();
    setup.state.errors.set(RequestType.SaveReminders, new AppError(AppErrorCode.ValidationFailed));
    const { flow } = await loaded(setup);

    await flow.accept();

    expect(flow.status.value).toBe(ReminderPromptStatus.Failed);
    expect(flow.messageKey.value).toBe(ReminderMessageKey.PromptRefused);
    expect(flow.isError.value).toBe(true);
  });

  it('says to get online without signal', async () => {
    const setup = setupReminderPrompt();
    setup.state.errors.set(RequestType.SaveReminders, new AppError(AppErrorCode.Offline));
    const { flow } = await loaded(setup);

    await flow.accept();

    expect(flow.messageKey.value).toBe(ReminderMessageKey.Offline);
  });

  it('is not remembered as "Not now" when it is set', async () => {
    const { flow, storage } = await loaded();

    await flow.accept();

    expect(storage.data.size).toBe(0);
  });
});
