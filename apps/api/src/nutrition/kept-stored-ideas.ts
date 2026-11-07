import type { StoredMealIdea } from '@stamina/contracts';
import { isMealIdeaDayCurrent } from '../meals/index.ts';
import type { ReadyNutritionDay } from './types.ts';

/**
 * The stored ideas of the day that stay when the day is written again, one entry per slot (`null`
 * where there is none): those of a row made for the day's type and inputs, and those of slots the
 * person has logged whatever the row was made for. A row made for another number of meals keeps
 * nothing.
 */
export function keptStoredIdeas(day: ReadyNutritionDay): (StoredMealIdea | null)[] {
  const { stored } = day;
  const aligned = stored !== undefined && stored.ideas.length === day.slots.length;
  const current =
    stored !== undefined && isMealIdeaDayCurrent(stored, day.targets.dayType, day.inputsHash);
  return day.slots.map((_, index) =>
    aligned && (current || day.statuses.has(index)) ? (stored.ideas[index] ?? null) : null,
  );
}
