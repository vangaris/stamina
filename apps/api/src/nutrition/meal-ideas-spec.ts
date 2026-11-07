import type { MealIdeasSpec } from '../meals/index.ts';
import type { ReadyNutritionDay } from './types.ts';

/** What the AI is asked about `slotIndexes` of the day: their targets and the person's food setup. */
export function mealIdeasSpecOf(
  day: ReadyNutritionDay,
  slotIndexes: readonly number[],
): MealIdeasSpec {
  return {
    locale: day.locale,
    pattern: day.setup.eatingPattern,
    effort: day.setup.cookingEffort,
    allergens: day.setup.allergens,
    dislikes: day.setup.dislikes,
    slots: slotIndexes.map((slotIndex) => ({ slotIndex, target: day.slots[slotIndex]! })),
  };
}
