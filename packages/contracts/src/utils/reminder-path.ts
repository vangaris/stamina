import { ApiPath } from '../enums/api-path.ts';
import type { ReminderSubpath } from '../enums/reminder-subpath.ts';

/** `/reminders`, or `/reminders/push-subscription`; shared by the client and the server's routes. */
export function reminderPath(subpath?: ReminderSubpath): string {
  return subpath === undefined ? ApiPath.Reminders : `${ApiPath.Reminders}/${subpath}`;
}
