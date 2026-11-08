import type { Db } from '../db/types.ts';
import { ReminderOutcome } from './enums/reminder-outcome.ts';
import { logReminderError } from './log-reminder-error.ts';
import { readScheduledReminders } from './read-scheduled-reminders.ts';
import { sendReminder } from './send-reminder.ts';
import type { ReminderRunResult, ReminderSenders, SendDueRemindersOptions } from './types.ts';

/**
 * One sender run at `now` (the scheduled trigger calls it every `REMINDER_SLOT_MINUTES`): sends the
 * daily Check-in reminder to everyone it is due for, at most one per person per local day, by push
 * when a device is registered and by email otherwise (see `deliverReminder`). Overlapping runs
 * cannot send twice (the day is claimed atomically first), and one person's failure, or a throw,
 * never stops the rest. `db` must be the owner connection: the run reads every person's reminder.
 * The result is counts only; nothing about who is ever returned or logged.
 */
export async function sendDueReminders(
  db: Db,
  senders: ReminderSenders,
  now: Date,
  options: SendDueRemindersOptions = {},
): Promise<ReminderRunResult> {
  const scheduled = await readScheduledReminders(db);
  const result: ReminderRunResult = {
    considered: scheduled.length,
    sentPush: 0,
    sentEmail: 0,
    skipped: 0,
    failed: 0,
  };
  for (const entry of scheduled) {
    const outcome = await sendReminder(db, senders, entry, now, options).catch((error) => {
      logReminderError(error);
      return ReminderOutcome.Failed;
    });
    switch (outcome) {
      case ReminderOutcome.SentPush:
        result.sentPush += 1;
        break;
      case ReminderOutcome.SentEmail:
        result.sentEmail += 1;
        break;
      case ReminderOutcome.Skipped:
        result.skipped += 1;
        break;
      case ReminderOutcome.Failed:
        result.failed += 1;
        break;
    }
  }
  return result;
}
