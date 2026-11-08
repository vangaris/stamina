import { and, eq } from 'drizzle-orm';
import { checkin } from '../db/schema.ts';
import type { Db } from '../db/types.ts';

/** Whether the person already sent a Check-in for that calendar day (their own day, `YYYY-MM-DD`). */
export async function hasCheckinOn(db: Db, userId: string, date: string): Promise<boolean> {
  const rows = await db
    .select({ id: checkin.id })
    .from(checkin)
    .where(and(eq(checkin.userId, userId), eq(checkin.date, date)))
    .limit(1);
  return rows.length > 0;
}
