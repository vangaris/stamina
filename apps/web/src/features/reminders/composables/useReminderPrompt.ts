import {
  AppError,
  AppErrorCode,
  getAccountEmail,
  getReminders,
  savePushSubscription,
  saveReminders,
} from '@stamina/app-core';
import { computed, ref } from 'vue';
import { useMediator } from '../../../mediator.ts';
import { DEFAULT_REMINDER_TIME, ROUTE_WHEN_SIGNED_OUT } from '../config.ts';
import { NotificationPermissionState } from '../enums/notification-permission-state.ts';
import { PushAvailability } from '../enums/push-availability.ts';
import { ReminderMessageKey } from '../enums/reminder-message-key.ts';
import { ReminderPromptStatus } from '../enums/reminder-prompt-status.ts';
import type { UseReminderPromptOptions } from '../types.ts';
import { canUsePush } from '../utils/can-use-push.ts';
import { createReminderPromptStore } from '../utils/create-reminder-prompt-store.ts';
import { deviceTimeZone } from '../utils/device-time-zone.ts';
import { isErrorMessageKey } from '../utils/is-error-message-key.ts';
import { requestNotificationPermission } from '../utils/request-notification-permission.ts';
import { subscribeToPush } from '../utils/subscribe-to-push.ts';
import { toReminderMessageKey } from '../utils/to-reminder-message-key.ts';

/**
 * The one-time "Want a daily reminder?" question shown after the person's first Check-in. It is
 * asked only while no reminder exists and "Not now" was never chosen on this phone (the choice
 * is kept in the store). "Yes" sets the reminder for `DEFAULT_REMINDER_TIME` in the phone's time
 * zone, to the email the person signed in with, and, when this phone can get push, asks the
 * notification permission first thing, so the same tap that answered the question also opens the
 * permission question. A refused permission or a failed subscription is not an error: the
 * reminder goes by email. A failed save keeps the question for another try.
 */
export function useReminderPrompt(options: UseReminderPromptOptions) {
  const { onNavigate } = options;
  const mediator = options.mediator ?? useMediator();
  const host = options.host ?? window;
  const readTimeZone = options.timeZone ?? deviceTimeZone;
  const store = options.store ?? createReminderPromptStore(localStorage);

  const status = ref(ReminderPromptStatus.Loading);
  const messageKey = ref<ReminderMessageKey | undefined>();
  /** The key a browser subscribes with; null when the server cannot send push. */
  let vapidPublicKey: string | null = null;

  const asking = computed(
    () =>
      status.value === ReminderPromptStatus.Asking ||
      status.value === ReminderPromptStatus.Saving ||
      status.value === ReminderPromptStatus.Failed,
  );
  const saving = computed(() => status.value === ReminderPromptStatus.Saving);
  const done = computed(() => status.value === ReminderPromptStatus.Done);
  const isError = computed(() => isErrorMessageKey(messageKey.value));

  /** Finds out whether to ask: not when a reminder exists, "Not now" was chosen, or the state cannot be read. */
  async function load() {
    if (store.dismissed()) {
      status.value = ReminderPromptStatus.Hidden;
      return;
    }
    try {
      const state = await mediator.send(getReminders());
      vapidPublicKey = state.vapidPublicKey;
      status.value =
        state.reminder === null ? ReminderPromptStatus.Asking : ReminderPromptStatus.Hidden;
    } catch (error) {
      if (error instanceof AppError && error.code === AppErrorCode.Unauthorized) {
        onNavigate(ROUTE_WHEN_SIGNED_OUT);
      }
      status.value = ReminderPromptStatus.Hidden;
    }
  }

  /** "Yes": call it from the tap, so the permission question is asked from the same gesture. */
  async function accept() {
    if (!asking.value || saving.value) return;
    status.value = ReminderPromptStatus.Saving;
    messageKey.value = undefined;
    const pushPossible = canUsePush(host) === PushAvailability.Available && vapidPublicKey !== null;
    // First thing, before any await on the network: browsers only ask from a tap's own call stack.
    const permission = pushPossible
      ? await requestNotificationPermission(host)
      : NotificationPermissionState.Default;
    try {
      const accountEmail = await mediator.send(getAccountEmail()).catch(() => null);
      await mediator.send(
        saveReminders({
          enabled: true,
          time: DEFAULT_REMINDER_TIME,
          timeZone: readTimeZone(),
          email: accountEmail,
        }),
      );
      const pushed =
        permission === NotificationPermissionState.Granted && vapidPublicKey !== null
          ? await subscribeAndSave(vapidPublicKey)
          : false;
      messageKey.value = pushed
        ? ReminderMessageKey.PromptDonePush
        : accountEmail === null
          ? ReminderMessageKey.PromptNoChannel
          : ReminderMessageKey.PromptDone;
      status.value = ReminderPromptStatus.Done;
    } catch (error) {
      if (error instanceof AppError && error.code === AppErrorCode.Unauthorized) {
        onNavigate(ROUTE_WHEN_SIGNED_OUT);
      }
      // The prompt has no email field: a refused address is the account's, to fix in Settings.
      messageKey.value = toReminderMessageKey(
        error,
        ReminderMessageKey.PromptFailed,
        ReminderMessageKey.PromptRefused,
      );
      status.value = ReminderPromptStatus.Failed;
    }
  }

  /** Whether this phone is now registered for push; a failure leaves the reminder to go by email. */
  async function subscribeAndSave(key: string): Promise<boolean> {
    const subscription = await subscribeToPush({ host, vapidPublicKey: key });
    if (!subscription) return false;
    try {
      await mediator.send(savePushSubscription(subscription));
      return true;
    } catch {
      return false;
    }
  }

  /** "Not now": never asked again on this phone. */
  function dismiss() {
    store.dismiss();
    status.value = ReminderPromptStatus.Hidden;
  }

  return {
    status,
    messageKey,
    asking,
    saving,
    done,
    isError,
    time: DEFAULT_REMINDER_TIME,
    load,
    accept,
    dismiss,
  };
}
