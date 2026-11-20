import { desc, eq, and, gte } from 'drizzle-orm';
import { checkin } from '../db/schema.ts';
import type { UserTx } from '../db/types.ts';

/**
 * The user's Check-ins with only the latest of each day (the newest by when it was sent): a
 * Correction adds a newer Check-in for a day and the older one stays stored, so what the rules
 * and the Calendar read must be this, never every row. `since` (`YYYY-MM-DD`) leaves out earlier
 * days. Oldest day first. Reads as the app role (row-level security).
 */
export async function latestCheckinPerDate(
  tx: UserTx,
  userId: string,
  since?: string,
): Promise<(typeof checkin.$inferSelect)[]> {
  return tx
    .selectDistinctOn([checkin.date])
    .from(checkin)
    .where(
      since === undefined
        ? eq(checkin.userId, userId)
        : and(eq(checkin.userId, userId), gte(checkin.date, since)),
    )
    .orderBy(checkin.date, desc(checkin.submittedAt), desc(checkin.id));
}
