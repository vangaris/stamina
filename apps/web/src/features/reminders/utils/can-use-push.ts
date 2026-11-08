import { NotificationPermissionState } from '../enums/notification-permission-state.ts';
import { DevicePlatform } from '../enums/device-platform.ts';
import { PushAvailability } from '../enums/push-availability.ts';
import type { PushHost } from '../types.ts';
import { detectDevicePlatform } from './detect-device-platform.ts';

/**
 * Whether this device can get the reminder as a push, and if not, why the screen should say so.
 * An iPhone or iPad gets push only from the Home Screen app, so a browser tab there is
 * `NeedsInstall` whatever the browser exposes. Elsewhere the browser needs a service worker, push
 * and notifications, and notifications must not be blocked. A permission still to be asked
 * (`default`) counts as available: the tap on "Turn on notifications" asks it.
 */
export function canUsePush(host: PushHost): PushAvailability {
  const { platform, standalone } = detectDevicePlatform(host);
  if (platform === DevicePlatform.Ios && !standalone) return PushAvailability.NeedsInstall;
  const { serviceWorker } = host.navigator;
  if (!serviceWorker || host.PushManager === undefined || !host.Notification) {
    return PushAvailability.Unsupported;
  }
  if (host.Notification.permission === NotificationPermissionState.Denied) {
    return PushAvailability.Blocked;
  }
  return PushAvailability.Available;
}
