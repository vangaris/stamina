import type { NutritionState } from '@stamina/contracts';
import type { AiGateway } from '../ai/index.ts';
import type { Db } from '../db/types.ts';
import { withUser } from '../db/with-user.ts';
import { ensureMealIdeas } from './ensure-meal-ideas.ts';
import { readNutritionSnapshot } from './read-nutrition-snapshot.ts';

/**
 * What Meals shows for `date`, with the day's AI ideas made first when they are due
 * (`ensureMealIdeas`). With `generate` false nothing is made and no model is called: the answer is
 * what is stored, or the rules' templates where nothing is, so it comes back at once.
 */
export async function readNutritionWithIdeas(
  db: Db,
  gateway: AiGateway,
  userId: string,
  date: string,
  now: () => Date,
  { generate = true }: { generate?: boolean } = {},
): Promise<NutritionState> {
  if (!generate) {
    const at = now();
    return (await withUser(db, userId, (tx) => readNutritionSnapshot(tx, userId, date, at))).state;
  }
  return (await ensureMealIdeas(db, gateway, userId, date, now)).state;
}
