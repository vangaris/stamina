import { NotificationPermissionState } from './enums/notification-permission-state.ts';
import { PushAvailability } from './enums/push-availability.ts';
import { ReminderMessageKey } from './enums/reminder-message-key.ts';
import { RoutePath } from '../../enums/route-path.ts';

/** What the "Yes, at …" button on the first-Check-in prompt sets: 18:00 local, on a reminder slot. */
export const DEFAULT_REMINDER_TIME = '18:00';

/** The reminder times run from 00:00 to the last slot before midnight. */
export const MINUTES_PER_DAY = 24 * 60;

/** Digits of an hour and a minute in `HH:MM`. */
export const TIME_DIGITS = 2;

/** The zone used when the browser does not report a usable one. */
export const FALLBACK_TIME_ZONE = 'UTC';

/** What the store keeps under the dismissed key once the person chose "Not now". */
export const PROMPT_DISMISSED_VALUE = 'true';

export const EMAIL_AUTOCOMPLETE = 'email';

/** The browser's `display-mode` media query of an app opened from the Home Screen. */
export const STANDALONE_DISPLAY_QUERY = '(display-mode: standalone)';

/** iPhone, iPad and iPod say so in their user agent. */
export const IOS_USER_AGENT = /iPhone|iPad|iPod/;

/** An iPad that asks for desktop sites calls itself a Mac; a real Mac has no touch screen. */
export const MAC_USER_AGENT = /Macintosh/;
export const IPADOS_MIN_TOUCH_POINTS = 2;

/** A push subscription must show a notification for every push; the browser enforces it. */
export const PUSH_USER_VISIBLE_ONLY = true;

/** What the notification section says for a device that cannot get push right now. */
export const PUSH_STATUS_MESSAGE: Record<
  Exclude<PushAvailability, PushAvailability.Available>,
  ReminderMessageKey
> = {
  [PushAvailability.NeedsInstall]: ReminderMessageKey.PushNeedsInstall,
  [PushAvailability.Unsupported]: ReminderMessageKey.PushUnsupported,
  [PushAvailability.Blocked]: ReminderMessageKey.PushBlocked,
};

/** The messages that say something went wrong (announced at once); the others only confirm. */
export const ERROR_MESSAGE_KEYS: readonly ReminderMessageKey[] = [
  ReminderMessageKey.SaveFailed,
  ReminderMessageKey.Offline,
  ReminderMessageKey.EmailInvalid,
  ReminderMessageKey.PushDenied,
  ReminderMessageKey.PushFailed,
  ReminderMessageKey.PromptFailed,
  ReminderMessageKey.PromptRefused,
];

export const ROUTE_WHEN_SIGNED_OUT = RoutePath.Start;

/** The browser's `NotificationPermission` words as the app's own enum. */
export const NOTIFICATION_PERMISSION_STATE: Record<
  NotificationPermission,
  NotificationPermissionState
> = {
  [NotificationPermissionState.Default]: NotificationPermissionState.Default,
  [NotificationPermissionState.Granted]: NotificationPermissionState.Granted,
  [NotificationPermissionState.Denied]: NotificationPermissionState.Denied,
};
