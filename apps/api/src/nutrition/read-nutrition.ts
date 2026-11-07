import type { NutritionState } from '@stamina/contracts';
import type { UserTx } from '../db/types.ts';
import { readNutritionDay } from './read-nutrition-day.ts';
import { toNutritionState } from './to-nutrition-state.ts';

/**
 * What Meals shows for `date` with no AI: `readNutritionDay`, laid out by `toNutritionState`. The
 * ideas are the day's stored ones where they still apply, else the rules' templates; nothing is
 * generated here (see `readNutritionWithIdeas`).
 */
export async function readNutrition(
  tx: UserTx,
  userId: string,
  date: string,
  now: Date,
): Promise<NutritionState> {
  return toNutritionState(tx, userId, await readNutritionDay(tx, userId, date, now));
}
