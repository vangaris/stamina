import { sql } from 'drizzle-orm';
import { mealIdeaDay } from '../db/schema.ts';
import type { UserTx } from '../db/types.ts';
import type { MealIdeaDayValues } from './types.ts';

/**
 * Creates the day's row or replaces its ideas, keeping `created_at` and, unless `anotherCount`
 * is given, the 'another idea' count, and keeping the day's claim unless `claimedAt: null`
 * clears it (the request that made the ideas settling its claim). Call it under `lockUser`, so
 * two writers of one day run one after the other.
 */
export async function storeMealIdeaDay(
  tx: UserTx,
  userId: string,
  date: string,
  { anotherCount, claimedAt, ...values }: MealIdeaDayValues,
): Promise<void> {
  const optional = {
    ...(anotherCount === undefined ? {} : { anotherCount }),
    ...(claimedAt === undefined ? {} : { claimedAt }),
  };
  await tx
    .insert(mealIdeaDay)
    .values({ userId, date, ...values, ...optional })
    .onConflictDoUpdate({
      target: [mealIdeaDay.userId, mealIdeaDay.date],
      set: { ...values, ...optional, updatedAt: sql`now()` },
    });
}
