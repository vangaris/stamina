import { NOTIFICATION_PERMISSION_STATE } from '../config.ts';
import { NotificationPermissionState } from '../enums/notification-permission-state.ts';
import type { PushHost } from '../types.ts';

/**
 * Asks the person whether Stamina may show notifications. Call it first thing in a tap handler:
 * browsers (Safari above all) only show the question to code a tap started. A browser without
 * notifications, or one whose question fails, answers `Default`: nothing was granted.
 */
export async function requestNotificationPermission(
  host: PushHost,
): Promise<NotificationPermissionState> {
  if (!host.Notification) return NotificationPermissionState.Default;
  try {
    return NOTIFICATION_PERMISSION_STATE[await host.Notification.requestPermission()];
  } catch {
    return NotificationPermissionState.Default;
  }
}
