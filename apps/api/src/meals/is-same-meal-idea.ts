import type { MealIdea } from '@stamina/domain';
import type { ShownMealIdea } from './types.ts';

/** A title compared without case, accents or spacing differences. */
const titleKey = (title: string): string =>
  title
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .join(' ');

/**
 * Whether `idea` is the meal `shown` already: the same set of ingredients (whatever the amounts)
 * or, when the shown idea has a title, the same title. 'Another idea' counts such an answer as
 * refused.
 */
export function isSameMealIdea(shown: ShownMealIdea, idea: MealIdea): boolean {
  const ids = new Set(idea.portions.map(({ ingredientId }) => ingredientId));
  const sameIngredients =
    ids.size === shown.ingredientIds.size && [...ids].every((id) => shown.ingredientIds.has(id));
  const sameTitle =
    shown.title !== null && idea.title !== null && titleKey(shown.title) === titleKey(idea.title);
  return sameIngredients || sameTitle;
}
