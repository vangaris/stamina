import { and, eq } from 'drizzle-orm';
import { reminder } from '../db/schema.ts';
import type { Db } from '../db/types.ts';

/** Gives the day back (`previous` is what `last_sent_on` held) so a later run inside the catch-up window retries. */
export async function releaseReminderClaim(
  db: Db,
  userId: string,
  date: string,
  previous: string | null,
): Promise<void> {
  await db
    .update(reminder)
    .set({ lastSentOn: previous })
    .where(and(eq(reminder.userId, userId), eq(reminder.lastSentOn, date)));
}
