import type { MealView } from '../types.ts';

/**
 * The meal whose status was just set or changed between two readings of the day, or `undefined`
 * when none was (a reading with the same statuses, or a status that was cleared). Meals are
 * matched by their slot index; the first change wins when several arrive at once.
 */
export function findNewlyLoggedMeal(
  before: readonly MealView[],
  after: readonly MealView[],
): MealView | undefined {
  return after.find((meal) => {
    if (meal.status === null) return false;
    return before.find(({ index }) => index === meal.index)?.status !== meal.status;
  });
}
