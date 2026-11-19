import { and, eq, sql } from 'drizzle-orm';
import { mealIdeaDay } from '../db/schema.ts';
import type { UserTx } from '../db/types.ts';
import type { MealIdeaClaim } from './types.ts';

/**
 * Gives up `claim` when nothing was learned (no model call reached the provider, or the request
 * failed): a row the claim created and nothing touched since (`updated_at` still equals
 * `created_at`) is deleted, so the day stores nothing as before; any other row keeps its content
 * and only loses the claim. A claim another request has taken over since (it expired) is left
 * alone.
 */
export async function releaseMealIdeaClaim(
  tx: UserTx,
  userId: string,
  date: string,
  claim: MealIdeaClaim,
): Promise<void> {
  const own = and(
    eq(mealIdeaDay.userId, userId),
    eq(mealIdeaDay.date, date),
    eq(mealIdeaDay.claimedAt, claim.at),
  );
  if (claim.created) {
    const deleted = await tx
      .delete(mealIdeaDay)
      .where(and(own, eq(mealIdeaDay.updatedAt, mealIdeaDay.createdAt)))
      .returning({ userId: mealIdeaDay.userId });
    if (deleted.length > 0) return;
  }
  await tx
    .update(mealIdeaDay)
    .set({ claimedAt: null, updatedAt: sql`now()` })
    .where(own);
}
