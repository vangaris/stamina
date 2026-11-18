import { MAX_ADVICE_MEAL_INGREDIENTS } from '@stamina/contracts';
import { describePortion, getIngredient, getTemplate, IdeaSource } from '@stamina/domain';
import type { Locale } from '@stamina/i18n';
import type { MealView, ReadyNutrition } from '../types.ts';
import { formatTime } from './format-time.ts';

/**
 * A meal slot as the screen draws it. Names and household measures are not sent by the server:
 * they are read from the app's own food data in the person's language, so they work offline. An
 * AI idea carries its own title and note; a template idea is named from the food data. A slot
 * with no idea, or a template this version does not know, has no title and no portions; an
 * ingredient this version does not know is left out of the portions.
 */
export function toMealView(
  meal: ReadyNutrition['meals'][number],
  index: number,
  locale: Locale,
): MealView {
  const base = { index, slot: meal.slot, time: formatTime(meal.at), status: meal.status };
  const idea = meal.idea;
  const ai = idea?.source === IdeaSource.Ai;
  const title = ai
    ? (idea?.title ?? undefined)
    : idea?.templateId
      ? getTemplate(idea.templateId)?.names[locale]
      : undefined;
  if (!idea || !title) {
    return {
      ...base,
      title: undefined,
      note: undefined,
      suggestedByAi: false,
      portions: [],
      ingredientIds: [],
      macros: undefined,
    };
  }
  return {
    ...base,
    title,
    note: ai ? (idea.note ?? undefined) : undefined,
    suggestedByAi: ai,
    portions: idea.portions.flatMap(({ ingredientId, grams }) => {
      const ingredient = getIngredient(ingredientId);
      return ingredient ? [describePortion(ingredient, grams, locale).line] : [];
    }),
    ingredientIds: idea.portions
      .map(({ ingredientId }) => ingredientId)
      .filter((id) => getIngredient(id) !== undefined)
      .slice(0, MAX_ADVICE_MEAL_INGREDIENTS),
    macros: {
      kcal: idea.kcal,
      proteinG: idea.proteinG,
      carbsG: idea.carbsG,
      fatG: idea.fatG,
    },
  };
}
