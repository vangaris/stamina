import { storedMealIdeaSchema } from '@stamina/contracts';
import { and, eq } from 'drizzle-orm';
import { z } from 'zod';
import { mealIdeaDay } from '../db/schema.ts';
import type { UserTx } from '../db/types.ts';
import type { MealIdeaDayRow } from './types.ts';

const ideasSchema = z.array(storedMealIdeaSchema.nullable());

/**
 * The meal ideas stored for the person's `date`, or `undefined` before there are any. A row whose
 * `ideas` no longer parse (a schema change) reads as one with no ideas, so its slots show the
 * rules' templates.
 */
export async function readMealIdeaDay(
  tx: UserTx,
  userId: string,
  date: string,
): Promise<MealIdeaDayRow | undefined> {
  const [row] = await tx
    .select()
    .from(mealIdeaDay)
    .where(and(eq(mealIdeaDay.userId, userId), eq(mealIdeaDay.date, date)));
  if (row === undefined) return undefined;
  const ideas = ideasSchema.safeParse(row.ideas);
  return { ...row, ideas: ideas.success ? ideas.data : [] };
}
