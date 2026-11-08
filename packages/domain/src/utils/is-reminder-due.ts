import { REMINDER_CATCH_UP_MINUTES } from '../config.ts';
import type { ReminderDueInput } from '../types.ts';
import { localMomentOf } from './local-moment-of.ts';
import { reminderTimeMinutes } from './reminder-time-minutes.ts';

/**
 * Whether the person's daily reminder should go out at `now`: their local clock has reached the
 * chosen time, is less than `REMINDER_CATCH_UP_MINUTES` past it, and nothing was sent for this
 * local day yet. A local time that does not exist (the clocks jump over it) is reached at the first
 * instant after the jump; one that happens twice is due on both passes, and `lastSentOn` stops the
 * second.
 */
export function isReminderDue({ now, timeZone, time, lastSentOn }: ReminderDueInput): boolean {
  const moment = localMomentOf(now, timeZone);
  if (lastSentOn === moment.date) return false;
  const at = reminderTimeMinutes(time);
  return moment.minutes >= at && moment.minutes < at + REMINDER_CATCH_UP_MINUTES;
}
