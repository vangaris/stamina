import type { ReminderState } from '@stamina/contracts';
import { toReminderSettings } from './to-reminder-settings.ts';
import type { ReminderRow } from './types.ts';

/**
 * What the reminder screen reads. `row` is `undefined` before the person saved anything. The push
 * keys never leave the server: only whether a device is registered. `vapidPublicKey` is what a
 * browser subscribes with, `null` when the server cannot send push.
 */
export function toReminderState(
  row: ReminderRow | undefined,
  vapidPublicKey: string | null,
): ReminderState {
  return {
    reminder: row === undefined ? null : toReminderSettings(row),
    pushSubscribed: (row?.pushEndpoint ?? null) !== null,
    vapidPublicKey,
  };
}
