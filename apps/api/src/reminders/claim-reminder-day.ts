import { and, eq, sql } from 'drizzle-orm';
import { reminder } from '../db/schema.ts';
import type { Db } from '../db/types.ts';
import type { ScheduledReminder } from './types.ts';

/**
 * Takes the person's reminder for that local day, atomically: one statement sets `last_sent_on`
 * only where it is not that day already, so of two overlapping runs exactly one gets `true` and
 * sends. A reminder switched off, or saved with another time or time zone, since the run read it
 * is not claimed: the run's idea of when it is due may be out of date.
 */
export async function claimReminderDay(
  db: Db,
  { userId, localTime, timeZone }: Pick<ScheduledReminder, 'userId' | 'localTime' | 'timeZone'>,
  date: string,
): Promise<boolean> {
  const claimed = await db
    .update(reminder)
    .set({ lastSentOn: date })
    .where(
      and(
        eq(reminder.userId, userId),
        eq(reminder.enabled, true),
        eq(reminder.localTime, localTime),
        eq(reminder.timeZone, timeZone),
        sql`${reminder.lastSentOn} is distinct from ${date}`,
      ),
    )
    .returning({ userId: reminder.userId });
  return claimed.length > 0;
}
