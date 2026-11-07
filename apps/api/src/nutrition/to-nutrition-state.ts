import { NutritionStatus, type NutritionState } from '@stamina/contracts';
import { mealSlots } from '@stamina/domain';
import type { UserTx } from '../db/types.ts';
import { resolveMealIdeas } from '../meals/index.ts';
import { readWaterTotal } from './read-water-total.ts';
import type { NutritionDay } from './types.ts';

/**
 * What Meals shows for a day read by `readNutritionDay`: `Off` and `Locked` as they are,
 * otherwise `Ready` with the water logged that day against the drinks target and the meal slots,
 * each with its idea (the stored AI or 'another idea' choice where it still applies, else the
 * rules' template; `null` when no template fits) and the latest status the person logged.
 */
export async function toNutritionState(
  tx: UserTx,
  userId: string,
  day: NutritionDay,
): Promise<NutritionState> {
  if (day.status !== NutritionStatus.Ready) return { status: day.status };

  const { setup, targets } = day;
  const ideas = resolveMealIdeas({
    stored: day.stored,
    dayType: targets.dayType,
    inputsHash: day.inputsHash,
    slots: day.slots,
    templateIdeas: day.templateIdeas,
    logged: new Set(day.statuses.keys()),
    pattern: setup.eatingPattern,
    allergens: setup.allergens,
    dislikes: setup.dislikes,
  });
  return {
    status: NutritionStatus.Ready,
    date: day.date,
    setup,
    targets,
    water: { ml: await readWaterTotal(tx, userId, day.date), targetMl: targets.drinksMl },
    meals: mealSlots(setup.mealsPerDay).map((meal, index) => ({
      ...meal,
      idea: ideas[index] ?? null,
      status: day.statuses.get(index) ?? null,
    })),
    rateCheck: day.rateCheck,
  };
}
