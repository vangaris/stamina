import type { FoodDislikes } from '@stamina/contracts';
import { eq, sql } from 'drizzle-orm';
import { lockUser } from '../db/lock-user.ts';
import { profile } from '../db/schema.ts';
import type { Db } from '../db/types.ts';
import { withUser } from '../db/with-user.ts';
import { readLatestScreening } from '../safety/read-latest-screening.ts';
import { MealNutritionOffError } from './meal-nutrition-off-error.ts';

/**
 * Replaces the foods the person does not want, after Meals is unlocked, and answers with the
 * stored list. Answers `null` before there is a profile or before the Unlock Meals setup (the
 * list belongs to that setup); throws `MealNutritionOffError` while the latest Screening has
 * Nutrition off, storing nothing. Only the list changes: the next read of a day sees the new
 * inputs and makes its meal ideas again for the slots with no meal logged. Under `lockUser`.
 */
export async function saveFoodDislikes(
  db: Db,
  userId: string,
  { dislikes }: FoodDislikes,
): Promise<FoodDislikes | null> {
  return withUser(db, userId, async (tx) => {
    await lockUser(tx, userId);
    const [own] = await tx.select().from(profile).where(eq(profile.userId, userId));
    if (own === undefined || own.nutritionWeightKg === null) return null;
    if ((await readLatestScreening(tx, userId))?.nutritionOff) throw new MealNutritionOffError();
    await tx
      .update(profile)
      .set({ dislikes, updatedAt: sql`now()` })
      .where(eq(profile.userId, userId));
    return { dislikes };
  });
}
