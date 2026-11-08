import type { ExportedReminder } from '@stamina/contracts';
import { toReminderSettings } from './to-reminder-settings.ts';
import type { ReminderRow } from './types.ts';

/** The reminder in the data export: the settings and whether a device is registered, never the keys. */
export function toExportedReminder(row: ReminderRow | undefined): ExportedReminder | null {
  const settings = row === undefined ? null : toReminderSettings(row);
  if (settings === null) return null;
  return { ...settings, pushSubscribed: (row?.pushEndpoint ?? null) !== null };
}
