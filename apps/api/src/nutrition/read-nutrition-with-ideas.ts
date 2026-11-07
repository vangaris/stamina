import type { NutritionState } from '@stamina/contracts';
import type { AiGateway } from '../ai/index.ts';
import type { Db } from '../db/types.ts';
import { ensureMealIdeas } from './ensure-meal-ideas.ts';

/** What Meals shows for `date`, with the day's AI ideas made first when they are due (`ensureMealIdeas`). */
export async function readNutritionWithIdeas(
  db: Db,
  gateway: AiGateway,
  userId: string,
  date: string,
  now: () => Date,
): Promise<NutritionState> {
  return (await ensureMealIdeas(db, gateway, userId, date, now)).state;
}
