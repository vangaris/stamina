import { isReminderDue, localMomentOf } from '@stamina/domain';
import type { Db } from '../db/types.ts';
import { buildReminderMessage } from './build-reminder-message.ts';
import { claimReminderDay } from './claim-reminder-day.ts';
import { deliverReminder } from './deliver-reminder.ts';
import { ReminderOutcome } from './enums/reminder-outcome.ts';
import { hasCheckinOn } from './has-checkin-on.ts';
import { logReminderError } from './log-reminder-error.ts';
import { releaseReminderClaim } from './release-reminder-claim.ts';
import type { ReminderSenders, ScheduledReminder, SendDueRemindersOptions } from './types.ts';

/**
 * One person's reminder at `now`: nothing unless it is due (their local time, inside the catch-up
 * window, not yet sent for their local day), they have not sent a Check-in for that day, and a
 * channel is available. The day is claimed before anything is sent; when every channel failed the
 * claim is given back, so the next run inside the window tries again.
 */
export async function sendReminder(
  db: Db,
  senders: ReminderSenders,
  entry: ScheduledReminder,
  now: Date,
  { webOrigin }: SendDueRemindersOptions,
): Promise<ReminderOutcome> {
  const due = isReminderDue({
    now,
    timeZone: entry.timeZone,
    time: entry.localTime,
    lastSentOn: entry.lastSentOn,
  });
  if (!due) return ReminderOutcome.Skipped;

  const { date } = localMomentOf(now, entry.timeZone);
  const hasChannel =
    (entry.subscription !== null && senders.push.available) ||
    (entry.email !== null && senders.email.available);
  if (!hasChannel || (await hasCheckinOn(db, entry.userId, date))) return ReminderOutcome.Skipped;
  if (!(await claimReminderDay(db, entry, date))) return ReminderOutcome.Skipped;

  const message = buildReminderMessage(entry.locale, webOrigin);
  let outcome: ReminderOutcome;
  try {
    outcome = await deliverReminder(db, senders, entry, message);
  } catch (error) {
    logReminderError(error);
    outcome = ReminderOutcome.Failed;
  }
  if (outcome === ReminderOutcome.Failed) {
    try {
      await releaseReminderClaim(db, entry.userId, date, entry.lastSentOn);
    } catch (error) {
      logReminderError(error);
    }
  }
  return outcome;
}
