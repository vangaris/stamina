import { and, eq, sql } from 'drizzle-orm';
import { mealIdeaDay } from '../db/schema.ts';
import type { UserTx } from '../db/types.ts';

/** Gives back a slot `takeAnotherSlot` took, for a tap that never reached the AI. */
export async function refundAnotherSlot(tx: UserTx, userId: string, date: string): Promise<void> {
  await tx
    .update(mealIdeaDay)
    .set({ anotherCount: sql`greatest(${mealIdeaDay.anotherCount} - 1, 0)` })
    .where(and(eq(mealIdeaDay.userId, userId), eq(mealIdeaDay.date, date)));
}
