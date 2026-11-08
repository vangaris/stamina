/** Whether this device can get the reminder as a push notification, and if not, why. */
export enum PushAvailability {
  /** The browser can subscribe, and notifications are not blocked. */
  Available = 'available',
  /** An iPhone or iPad: push works only once the app is on the Home Screen. */
  NeedsInstall = 'needs-install',
  /** The browser has no service worker, push or notifications. */
  Unsupported = 'unsupported',
  /** The person (or the phone) refused notifications for the app. */
  Blocked = 'blocked',
}
