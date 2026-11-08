import type { ReminderSettings } from '@stamina/contracts';
import type { ReminderRow } from './types.ts';

/** The settings a row holds, or `null` while the row only carries a registered device. */
export function toReminderSettings(row: ReminderRow): ReminderSettings | null {
  if (row.enabled === null || row.localTime === null || row.timeZone === null) return null;
  return {
    enabled: row.enabled,
    time: row.localTime,
    timeZone: row.timeZone,
    email: row.email,
  };
}
