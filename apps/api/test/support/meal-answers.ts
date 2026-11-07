import { findNeverAdviseTerm, getIngredient, INGREDIENTS } from '@stamina/domain';
import type { AiRequest } from '../../src/ai/index.ts';
import { PROMPT_DATA_MARKER, type MealIdeasAnswer } from '../../src/meals/index.ts';

/** What a meal-ideas prompt carries as data, after its fixed instructions. */
export interface MealPromptData {
  locale: string;
  eatingPattern: string;
  cookingEffort: string;
  slots: { slotIndex: number; kind: string; proteinG: number; carbsG: number; kcal: number }[];
  avoid: string[];
  notThese: string[];
  ingredients: {
    id: string;
    name: string;
    units: { index: number; name: string; grams: number }[];
  }[];
}

export type AnswerMeal = MealIdeasAnswer['meals'][number];

export const promptDataOf = (request: AiRequest<unknown>): MealPromptData =>
  JSON.parse(request.prompt.split(PROMPT_DATA_MARKER)[1]!) as MealPromptData;

/** `units` of unit `unitIndex` of an ingredient, in grams as the server computes them. */
const gramsOf = (id: string, units: number, unitIndex: number): number =>
  Math.max(1, Math.round(units * getIngredient(id)!.units[unitIndex]!.grams));

/** The protein of `units` of unit `unitIndex` of an ingredient, as the server computes it. */
const proteinOf = (id: string, units: number, unitIndex: number): number =>
  (getIngredient(id)!.per100g.proteinG * gramsOf(id, units, unitIndex)) / 100;

/** The energy of `units` of unit `unitIndex` of an ingredient, as the server computes it. */
const kcalOf = (id: string, units: number, unitIndex: number): number =>
  (getIngredient(id)!.per100g.kcal * gramsOf(id, units, unitIndex)) / 100;

/** 0.5 to 20 household units, the amounts a meal may use. */
const UNIT_STEPS = Array.from({ length: 40 }, (_, index) => (index + 1) / 2);

/** Ingredients with plain text names that a meal can lean on for protein, richest first. */
const PROTEIN_IDS = INGREDIENTS.filter(
  (ingredient) =>
    ingredient.per100g.proteinG >= 9 &&
    !findNeverAdviseTerm(ingredient.names.en) &&
    !findNeverAdviseTerm(ingredient.names.el),
).map(({ id }) => id);
const CARB_IDS = INGREDIENTS.filter(
  (ingredient) =>
    ingredient.per100g.carbsG >= 40 &&
    !findNeverAdviseTerm(ingredient.names.en) &&
    !findNeverAdviseTerm(ingredient.names.el),
).map(({ id }) => id);

/**
 * A meal for one slot that passes every validator: one protein ingredient and one carb ingredient
 * from the ingredients the prompt offered (or from `ids`, protein ingredient first), in the
 * amounts that land the meal's protein within 15 % of the slot's target and its energy close to
 * the slot's. The title and note are plain dish text in the prompt's language.
 */
export function validMeal(
  data: MealPromptData,
  slot: MealPromptData['slots'][number],
  ids?: readonly [string, string],
): AnswerMeal {
  const offered = new Set(data.ingredients.map(({ id }) => id));
  const proteins = ids ? [ids[0]] : PROTEIN_IDS.filter((id) => offered.has(id));
  const carb =
    ids?.[1] ??
    CARB_IDS.filter((id) => offered.has(id)).sort(
      (a, b) => proteinOf(a, 1, 0) - proteinOf(b, 1, 0),
    )[0]!;
  for (const energyTolerance of [0.25, 0.38]) {
    for (const protein of proteins
      .slice(slot.slotIndex % Math.max(proteins.length, 1))
      .concat(proteins)) {
      let best: { proteinUnits: number; carbUnits: number; protein: number; error: number } | null =
        null;
      for (const proteinUnits of UNIT_STEPS) {
        for (const carbUnits of UNIT_STEPS) {
          const total = proteinOf(protein, proteinUnits, 0) + proteinOf(carb, carbUnits, 0);
          const energy = kcalOf(protein, proteinUnits, 0) + kcalOf(carb, carbUnits, 0);
          const proteinError = Math.abs(total - slot.proteinG) / slot.proteinG;
          const energyError = Math.abs(energy - slot.kcal) / slot.kcal;
          if (proteinError > 0.15 || energyError > energyTolerance) continue;
          if (best === null || proteinError + energyError < best.error) {
            best = { proteinUnits, carbUnits, protein: total, error: proteinError + energyError };
          }
        }
      }
      if (best !== null) {
        const names = [protein, carb].map(
          (id) => data.ingredients.find((ingredient) => ingredient.id === id)?.name ?? id,
        );
        const greek = data.locale === 'el';
        return {
          slotIndex: slot.slotIndex,
          title: (greek ? `${names[0]} με ${names[1]}` : `${names[0]} with ${names[1]}`).slice(
            0,
            60,
          ),
          note: greek ? `Μαγειρέψτε και σερβίρετε μαζί.` : 'Cook both and serve together.',
          proteinEstimateG: Math.round(best.protein),
          portions: [
            { ingredientId: protein, units: best.proteinUnits, unitIndex: 0 },
            { ingredientId: carb, units: best.carbUnits, unitIndex: 0 },
          ],
        };
      }
    }
  }
  throw new Error(`no meal reaches ${slot.proteinG} g of protein and ${slot.kcal} kcal`);
}

/**
 * Like `validMeal`, but not made of exactly the ingredients the prompt's `notThese` names (which
 * is what a model told not to repeat the shown dish would do).
 */
export function mealAvoidingShown(
  data: MealPromptData,
  slot: MealPromptData['slots'][number],
): AnswerMeal {
  const shown = new Set(data.notThese);
  const sameAsShown = (meal: AnswerMeal) =>
    meal.portions.length === shown.size && meal.portions.every((p) => shown.has(p.ingredientId));
  const first = validMeal(data, slot);
  if (!sameAsShown(first)) return first;
  const offered = new Set(data.ingredients.map(({ id }) => id));
  for (const protein of PROTEIN_IDS.filter((id) => offered.has(id))) {
    for (const carb of CARB_IDS.filter((id) => offered.has(id) && id !== protein)) {
      try {
        const meal = validMeal(data, slot, [protein, carb]);
        if (!sameAsShown(meal)) return meal;
      } catch {
        // This pair cannot reach the slot's protein: try the next.
      }
    }
  }
  throw new Error('no other meal reaches the slot');
}

/** An answer with a valid meal for every slot the prompt asked for; `change` may damage some. */
export function validAnswer(
  request: AiRequest<unknown>,
  change: (meal: AnswerMeal, slot: MealPromptData['slots'][number]) => AnswerMeal = (meal) => meal,
): MealIdeasAnswer {
  const data = promptDataOf(request);
  return { meals: data.slots.map((slot) => change(validMeal(data, slot), slot)) };
}
