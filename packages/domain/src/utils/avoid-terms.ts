import { Allergen } from '../enums/allergen.ts';

/** The allergens in plain English, as an unlabelled foods-to-avoid word. */
const ALLERGEN_NAMES: Record<Allergen, string> = {
  [Allergen.Celery]: 'celery',
  [Allergen.Gluten]: 'gluten',
  [Allergen.Crustaceans]: 'crustaceans',
  [Allergen.Eggs]: 'eggs',
  [Allergen.Fish]: 'fish',
  [Allergen.Lupin]: 'lupin',
  [Allergen.Milk]: 'milk',
  [Allergen.Molluscs]: 'molluscs',
  [Allergen.Mustard]: 'mustard',
  [Allergen.TreeNuts]: 'tree nuts',
  [Allergen.Peanuts]: 'peanuts',
  [Allergen.Sesame]: 'sesame',
  [Allergen.Soybeans]: 'soybeans',
  [Allergen.Sulphites]: 'sulphites',
};

/**
 * One sorted, unlabelled list of what to leave out: the allergens' English names and the dislike
 * texts, trimmed, blanks dropped, duplicates removed. The list never says which is which.
 */
export function avoidTerms(input: {
  allergens: readonly Allergen[];
  dislikes: readonly string[];
}): string[] {
  const terms = [
    ...input.allergens.map((allergen) => ALLERGEN_NAMES[allergen]),
    ...input.dislikes.map((dislike) => dislike.trim()),
  ].filter((term) => term !== '');
  return [...new Set(terms)].sort((a, b) => a.localeCompare(b, 'en'));
}
