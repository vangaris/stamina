import { NAME_QUALIFIER_SEPARATOR } from '../config.ts';
import { ALLERGEN_TERMS } from '../data/allergen-terms.ts';
import { INGREDIENTS } from '../data/ingredients.ts';
import type { Allergen } from '../enums/allergen.ts';
import { MealIdeaProblem } from '../enums/meal-idea-problem.ts';
import type { MealIdeaCheckInput } from '../types.ts';
import { canonicalText } from './canonical-text.ts';
import { matchesDislike } from './matches-dislike.ts';
import { originsAllowedBy } from './origins-allowed-by.ts';
import { stemWords } from './stem-text.ts';

/** A phrase as the stems of its words, so "eggs" and "egg", "ντομάτες" and "ντομάτα" are one. */
function phraseOf(text: string): string[] {
  return stemWords(canonicalText(text));
}

/** The phrases that name each ingredient: its name up to the first comma, in each language. */
const INGREDIENT_PHRASES = INGREDIENTS.map((ingredient) => ({
  ingredient,
  phrases: [ingredient.names.en, ingredient.names.el]
    .map((name) => phraseOf(name.split(NAME_QUALIFIER_SEPARATOR)[0] ?? ''))
    .filter((phrase) => phrase.length > 0),
}));

const ALLERGEN_PHRASES = Object.fromEntries(
  Object.entries(ALLERGEN_TERMS).map(([allergen, { en, el }]) => [
    allergen,
    [...en, ...el].map(phraseOf).filter((phrase) => phrase.length > 0),
  ]),
) as Record<Allergen, string[][]>;

/** Where `phrase` starts in `tokens`, as whole words in order. */
function startsOf(tokens: readonly string[], phrase: readonly string[]): number[] {
  const starts: number[] = [];
  for (let start = 0; start + phrase.length <= tokens.length; start += 1) {
    if (phrase.every((stem, offset) => tokens[start + offset] === stem)) starts.push(start);
  }
  return starts;
}

/** `tokens` with the words of every occurrence of `phrases` blanked, so nothing can match them. */
function blank(tokens: readonly string[], phrases: readonly (readonly string[])[]): string[] {
  const blanked = [...tokens];
  for (const phrase of phrases) {
    for (const start of startsOf(tokens, phrase)) blanked.fill('', start, start + phrase.length);
  }
  return blanked;
}

/**
 * Whether a title or note names food the person must not be served, which no ingredient id can
 * show because the text is free: the name of an ingredient that was not offered because of an
 * allergen, the eating pattern or a dislike; a word of the person's own allergens (milk, butter,
 * cheese for a milk allergy); or one of their dislikes. Words are matched whole and as a phrase, in
 * stems ("olive oil" is not "sesame oil"), and the names of the ingredients that were offered are
 * set aside first ("almond milk" for a milk allergy, "olive oil" for a dislike of olives). Returns
 * the problem code, or `undefined` when the text names none.
 */
export function findExcludedFoodText(
  text: string,
  input: MealIdeaCheckInput,
): MealIdeaProblem | undefined {
  const open = blank(
    phraseOf(text),
    INGREDIENT_PHRASES.filter(({ ingredient }) =>
      input.allowedIngredientIds.has(ingredient.id),
    ).flatMap(({ phrases }) => phrases),
  );
  const mentions = (phrases: readonly (readonly string[])[]) =>
    phrases.some((phrase) => startsOf(open, phrase).length > 0);

  const avoided = new Set(input.allergens);
  const origins = new Set(originsAllowedBy(input.pattern));
  const dislikes = input.dislikes.map(phraseOf).filter((phrase) => phrase.length > 0);
  const excluded = INGREDIENT_PHRASES.filter(
    ({ ingredient }) => !input.allowedIngredientIds.has(ingredient.id),
  );
  const named = (reason: (ingredient: (typeof INGREDIENTS)[number]) => boolean) =>
    mentions(
      excluded.filter(({ ingredient }) => reason(ingredient)).flatMap(({ phrases }) => phrases),
    );

  if (
    named((ingredient) => ingredient.allergens.some((allergen) => avoided.has(allergen))) ||
    mentions(input.allergens.flatMap((allergen) => ALLERGEN_PHRASES[allergen]))
  ) {
    return MealIdeaProblem.AllergenText;
  }
  if (named((ingredient) => !origins.has(ingredient.origin))) return MealIdeaProblem.Origin;
  if (
    named((ingredient) => input.dislikes.some((dislike) => matchesDislike(dislike, ingredient))) ||
    mentions(dislikes)
  ) {
    return MealIdeaProblem.DislikeText;
  }
  return undefined;
}
