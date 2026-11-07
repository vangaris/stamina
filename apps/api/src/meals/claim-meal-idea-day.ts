import { and, eq, isNotNull, isNull, lt, ne, or, sql } from 'drizzle-orm';
import { mealIdeaDay } from '../db/schema.ts';
import type { UserTx } from '../db/types.ts';
import { MEAL_IDEAS_CLAIM_TTL_MS, MEAL_IDEAS_PROMPT_VERSION } from './config.ts';
import type { MealIdeaClaim, MealIdeaClaimInput } from './types.ts';

/**
 * Takes the right to make the day's ideas, atomically, before any model call: the first of
 * several simultaneous requests wins and the others get `null` (they serve templates this once
 * and never call the model). With no row for the day it inserts an empty one (`ideas` all
 * `null`, so it shows the templates) with `claimed_at` set (`created: true`); with a row made
 * for another day type or inputs it sets `claimed_at` on it and keeps its ideas (`created:
 * false`). A claim older than `MEAL_IDEAS_CLAIM_TTL_MS` is dead (its request never settled it)
 * and is taken over the same way. `storeMealIdeaDay` with `claimedAt: null` settles a claim and
 * `releaseMealIdeaClaim` gives one up.
 */
export async function claimMealIdeaDay(
  tx: UserTx,
  userId: string,
  date: string,
  { dayType, inputsHash, slotCount, at }: MealIdeaClaimInput,
): Promise<MealIdeaClaim | null> {
  const [inserted] = await tx
    .insert(mealIdeaDay)
    .values({
      userId,
      date,
      dayType,
      inputsHash,
      ideas: Array.from({ length: slotCount }, () => null),
      promptVersion: MEAL_IDEAS_PROMPT_VERSION,
      claimedAt: at,
    })
    .onConflictDoNothing()
    .returning({ userId: mealIdeaDay.userId });
  if (inserted !== undefined) return { at, created: true };

  const [taken] = await tx
    .update(mealIdeaDay)
    .set({ claimedAt: at, updatedAt: sql`now()` })
    .where(
      and(
        eq(mealIdeaDay.userId, userId),
        eq(mealIdeaDay.date, date),
        or(
          and(
            isNull(mealIdeaDay.claimedAt),
            or(ne(mealIdeaDay.dayType, dayType), ne(mealIdeaDay.inputsHash, inputsHash)),
          ),
          and(
            isNotNull(mealIdeaDay.claimedAt),
            lt(mealIdeaDay.claimedAt, new Date(at.getTime() - MEAL_IDEAS_CLAIM_TTL_MS)),
          ),
        ),
      ),
    )
    .returning({ userId: mealIdeaDay.userId });
  return taken === undefined ? null : { at, created: false };
}
