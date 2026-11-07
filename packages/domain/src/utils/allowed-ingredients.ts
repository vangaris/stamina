import { INGREDIENTS } from '../data/ingredients.ts';
import type { Ingredient, TemplateEligibilityInput } from '../types.ts';
import { matchesDislike } from './matches-dislike.ts';
import { originsAllowedBy } from './origins-allowed-by.ts';

/**
 * The ingredients a person may be offered: the origin fits the eating pattern, none of their
 * allergens, and no dislike names it. Judged from the ingredient, as `eligibleTemplates` does.
 */
export function allowedIngredients(input: TemplateEligibilityInput): Ingredient[] {
  const origins = new Set(originsAllowedBy(input.pattern));
  const avoided = new Set(input.allergens);
  return INGREDIENTS.filter(
    (ingredient) =>
      origins.has(ingredient.origin) &&
      !ingredient.allergens.some((allergen) => avoided.has(allergen)) &&
      !input.dislikes.some((dislike) => matchesDislike(dislike, ingredient)),
  );
}
