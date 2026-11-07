import { lt, sql } from 'drizzle-orm';
import { mealIdeaDay } from '../db/schema.ts';
import type { UserTx } from '../db/types.ts';
import { MEAL_IDEAS_ANOTHER_PER_DAY, MEAL_IDEAS_PROMPT_VERSION } from './config.ts';
import type { MealIdeaClaimInput } from './types.ts';

/**
 * Takes one of the day's `MEAL_IDEAS_ANOTHER_PER_DAY` AI 'another idea' slots, atomically, before
 * the model is asked: `another_count + 1` where it is still below the limit, in one statement, so
 * simultaneous taps cannot all pass the check. Creates the day's row (no ideas yet) when there is
 * none. Returns `false` when the day's slots are used up. Give the slot back with
 * `refundAnotherSlot` when the tap never reached the AI.
 */
export async function takeAnotherSlot(
  tx: UserTx,
  userId: string,
  date: string,
  { dayType, inputsHash, slotCount }: Omit<MealIdeaClaimInput, 'at'>,
): Promise<boolean> {
  const taken = await tx
    .insert(mealIdeaDay)
    .values({
      userId,
      date,
      dayType,
      inputsHash,
      ideas: Array.from({ length: slotCount }, () => null),
      promptVersion: MEAL_IDEAS_PROMPT_VERSION,
      anotherCount: 1,
    })
    .onConflictDoUpdate({
      target: [mealIdeaDay.userId, mealIdeaDay.date],
      set: { anotherCount: sql`${mealIdeaDay.anotherCount} + 1`, updatedAt: sql`now()` },
      setWhere: lt(mealIdeaDay.anotherCount, MEAL_IDEAS_ANOTHER_PER_DAY),
    })
    .returning({ userId: mealIdeaDay.userId });
  return taken.length > 0;
}
