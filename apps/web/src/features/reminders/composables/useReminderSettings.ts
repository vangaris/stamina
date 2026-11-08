import {
  AppError,
  AppErrorCode,
  getAccountEmail,
  getReminders,
  removePushSubscription,
  savePushSubscription,
  saveReminders,
} from '@stamina/app-core';
import type { ReminderState } from '@stamina/contracts';
import { computed, ref } from 'vue';
import { useMediator } from '../../../mediator.ts';
import { DEFAULT_REMINDER_TIME, PUSH_STATUS_MESSAGE, ROUTE_WHEN_SIGNED_OUT } from '../config.ts';
import { NotificationPermissionState } from '../enums/notification-permission-state.ts';
import { PushAvailability } from '../enums/push-availability.ts';
import { ReminderMessageKey } from '../enums/reminder-message-key.ts';
import { ReminderStatus } from '../enums/reminder-status.ts';
import type { UseReminderSettingsOptions } from '../types.ts';
import { buildReminderTimes } from '../utils/build-reminder-times.ts';
import { canUsePush } from '../utils/can-use-push.ts';
import { deviceTimeZone } from '../utils/device-time-zone.ts';
import { findPushSubscription } from '../utils/find-push-subscription.ts';
import { isErrorMessageKey } from '../utils/is-error-message-key.ts';
import { requestNotificationPermission } from '../utils/request-notification-permission.ts';
import { subscribeToPush } from '../utils/subscribe-to-push.ts';
import { toReminderMessageKey } from '../utils/to-reminder-message-key.ts';

/**
 * The reminder screen: the daily Check-in reminder on or off, the time (a quarter hour, local to
 * the phone's time zone), this phone's notifications and the email used when there are none.
 * Notification permission is asked only from `turnOnNotifications`, which a tap must call. Saving
 * needs signal: a failed save keeps what was typed and says so. Nothing here is logged or kept
 * beyond the server's copy; the email defaults to the one the person signed in with.
 */
export function useReminderSettings(options: UseReminderSettingsOptions) {
  const { onNavigate } = options;
  const mediator = options.mediator ?? useMediator();
  const host = options.host ?? window;
  const readTimeZone = options.timeZone ?? deviceTimeZone;

  const status = ref(ReminderStatus.Loading);
  const enabled = ref(false);
  const time = ref(DEFAULT_REMINDER_TIME);
  const email = ref('');
  /** The server holds a push device for the person: this phone or another one. */
  const pushSubscribed = ref(false);
  /** This browser holds a push subscription of its own. */
  const browserSubscribed = ref(false);
  const vapidPublicKey = ref<string | null>(null);
  const availability = ref(canUsePush(host));
  const saving = ref(false);
  const pushBusy = ref(false);
  const messageKey = ref<ReminderMessageKey | undefined>();

  const timeZone = readTimeZone();
  const times = buildReminderTimes();
  const timeOptions = times.map((value) => ({ value, label: value }));

  const isError = computed(() => isErrorMessageKey(messageKey.value));
  /** Notifications are on for this phone: the server has a device and this browser has the subscription. */
  const notificationsOnHere = computed(() => pushSubscribed.value && browserSubscribed.value);
  /** The server's device is another one: turning on here replaces it. */
  const notificationsOnElsewhere = computed(() => pushSubscribed.value && !browserSubscribed.value);
  /** "Turn on notifications" is offered: this phone can get push, the server can send it, and it is not on here yet. */
  const canTurnOnNotifications = computed(
    () =>
      availability.value === PushAvailability.Available &&
      vapidPublicKey.value !== null &&
      !notificationsOnHere.value,
  );
  /** The email field's message, when the save was refused for the address. */
  const emailErrorKey = computed(() =>
    messageKey.value === ReminderMessageKey.EmailInvalid ? messageKey.value : undefined,
  );
  /** Why this phone cannot get push, when it cannot. */
  const pushStatusKey = computed(() => {
    if (availability.value !== PushAvailability.Available) {
      return PUSH_STATUS_MESSAGE[availability.value];
    }
    return vapidPublicKey.value === null ? ReminderMessageKey.PushUnavailable : undefined;
  });

  function apply(state: ReminderState) {
    pushSubscribed.value = state.pushSubscribed;
    vapidPublicKey.value = state.vapidPublicKey;
  }

  function signedOut(error: unknown) {
    if (error instanceof AppError && error.code === AppErrorCode.Unauthorized) {
      onNavigate(ROUTE_WHEN_SIGNED_OUT);
    }
  }

  /** Reads the saved reminder; the email field starts with the address the person signed in with. */
  async function load() {
    status.value = ReminderStatus.Loading;
    try {
      const state = await mediator.send(getReminders());
      const accountEmail = await mediator.send(getAccountEmail()).catch(() => null);
      apply(state);
      browserSubscribed.value = (await findPushSubscription({ host })) !== null;
      if (state.reminder) {
        enabled.value = state.reminder.enabled;
        time.value = state.reminder.time;
      }
      email.value = state.reminder ? (state.reminder.email ?? '') : (accountEmail ?? '');
      status.value = ReminderStatus.Ready;
    } catch (error) {
      signedOut(error);
      status.value = ReminderStatus.LoadFailed;
    }
  }

  async function save() {
    if (saving.value) return;
    const trimmed = email.value.trim();
    saving.value = true;
    messageKey.value = undefined;
    try {
      const state = await mediator.send(
        saveReminders({
          enabled: enabled.value,
          time: time.value,
          timeZone,
          email: trimmed === '' ? null : trimmed,
        }),
      );
      apply(state);
      email.value = trimmed;
      messageKey.value = ReminderMessageKey.Saved;
    } catch (error) {
      signedOut(error);
      messageKey.value = toReminderMessageKey(error, ReminderMessageKey.SaveFailed);
    } finally {
      saving.value = false;
    }
  }

  /** Subscribes this phone to push. Call it from a tap: the permission question is asked first. */
  async function turnOnNotifications() {
    const key = vapidPublicKey.value;
    if (pushBusy.value || !canTurnOnNotifications.value || key === null) return;
    pushBusy.value = true;
    messageKey.value = undefined;
    try {
      const permission = await requestNotificationPermission(host);
      availability.value = canUsePush(host);
      if (permission !== NotificationPermissionState.Granted) {
        messageKey.value = ReminderMessageKey.PushDenied;
        return;
      }
      const subscription = await subscribeToPush({ host, vapidPublicKey: key });
      if (!subscription) {
        messageKey.value = ReminderMessageKey.PushFailed;
        return;
      }
      apply(await mediator.send(savePushSubscription(subscription)));
      browserSubscribed.value = true;
      messageKey.value = ReminderMessageKey.PushOn;
    } catch (error) {
      signedOut(error);
      messageKey.value = toReminderMessageKey(error, ReminderMessageKey.PushFailed);
    } finally {
      pushBusy.value = false;
    }
  }

  /** Forgets this phone: the reminder then goes by email. */
  async function turnOffNotifications() {
    if (pushBusy.value) return;
    pushBusy.value = true;
    messageKey.value = undefined;
    try {
      apply(await mediator.send(removePushSubscription()));
      messageKey.value = ReminderMessageKey.PushOff;
    } catch (error) {
      signedOut(error);
      messageKey.value = toReminderMessageKey(error, ReminderMessageKey.SaveFailed);
    } finally {
      pushBusy.value = false;
    }
  }

  return {
    status,
    enabled,
    time,
    email,
    timeOptions,
    timeZone,
    notificationsOnHere,
    notificationsOnElsewhere,
    saving,
    pushBusy,
    messageKey,
    isError,
    emailErrorKey,
    canTurnOnNotifications,
    pushStatusKey,
    load,
    save,
    turnOnNotifications,
    turnOffNotifications,
  };
}
