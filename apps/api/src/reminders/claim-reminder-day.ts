import { and, eq, sql } from 'drizzle-orm';
import { reminder } from '../db/schema.ts';
import type { Db } from '../db/types.ts';

/**
 * Takes the person's reminder for that local day, atomically: one statement sets `last_sent_on`
 * only where it is not that day already, so of two overlapping runs exactly one gets `true` and
 * sends. A reminder switched off since the run read it is not claimed.
 */
export async function claimReminderDay(db: Db, userId: string, date: string): Promise<boolean> {
  const claimed = await db
    .update(reminder)
    .set({ lastSentOn: date })
    .where(
      and(
        eq(reminder.userId, userId),
        eq(reminder.enabled, true),
        sql`${reminder.lastSentOn} is distinct from ${date}`,
      ),
    )
    .returning({ userId: reminder.userId });
  return claimed.length > 0;
}
