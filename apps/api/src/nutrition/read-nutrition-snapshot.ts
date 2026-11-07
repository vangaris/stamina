import type { UserTx } from '../db/types.ts';
import { readNutritionDay } from './read-nutrition-day.ts';
import { toNutritionState } from './to-nutrition-state.ts';
import type { NutritionSnapshot } from './types.ts';

/** `readNutritionDay` and its `toNutritionState`, read in one transaction. */
export async function readNutritionSnapshot(
  tx: UserTx,
  userId: string,
  date: string,
  now: Date,
): Promise<NutritionSnapshot> {
  const day = await readNutritionDay(tx, userId, date, now);
  return { day, state: await toNutritionState(tx, userId, day) };
}
