import { getIngredient, type Ingredient } from '@stamina/domain';
import {
  HARNESS_ENERGY_TOLERANCE,
  HARNESS_MAX_UNITS,
  HARNESS_MEAL_TEXT,
  HARNESS_POOL_SIZE,
  HARNESS_PRIMARY_PROTEIN_SHARES,
  HARNESS_PROTEIN_TOLERANCE,
  HARNESS_UNIT_STEP,
} from './config.ts';
import { dataOfPrompt } from './prompt-data.ts';
import type { MealIdeasPromptData } from './types.ts';

/** One household amount of an ingredient and the protein and energy it holds, as the server will compute it. */
interface Option {
  ingredientId: string;
  units: number;
  unitIndex: number;
  proteinG: number;
  kcal: number;
}

function optionsOf(ingredient: Ingredient): Option[] {
  const steps = Array.from({ length: HARNESS_MAX_UNITS / HARNESS_UNIT_STEP }, (_, i) => i + 1);
  return ingredient.units.flatMap((unit, unitIndex) =>
    steps.map((step) => {
      const units = step * HARNESS_UNIT_STEP;
      const grams = Math.max(1, Math.round(units * unit.grams));
      return {
        ingredientId: ingredient.id,
        units,
        unitIndex,
        proteinG: (grams * ingredient.per100g.proteinG) / 100,
        kcal: (grams * ingredient.per100g.kcal) / 100,
      };
    }),
  );
}

/** The option whose protein is nearest `target`. */
function nearest(options: readonly Option[], target: number): Option {
  return options.reduce((best, option) =>
    Math.abs(option.proteinG - target) < Math.abs(best.proteinG - target) ? option : best,
  );
}

/**
 * A meal-ideas answer built from the catalogue in the prompt: for every slot one of the most
 * protein-dense ingredients and a second ingredient of the catalogue, sized so the meal's protein
 * and energy land within the tolerances of the slot's targets, with a fixed neutral title and note
 * in the person's language. It uses only what the prompt offered, so allergens and dislikes cannot
 * appear.
 */
export function harnessMealIdeasAnswer(prompt: string) {
  const data = dataOfPrompt<MealIdeasPromptData>(prompt);
  const offered = data.ingredients
    .flatMap(({ id }) => getIngredient(id) ?? [])
    .sort((a, b) => b.per100g.proteinG - a.per100g.proteinG || a.id.localeCompare(b.id));
  const dense = offered.slice(0, HARNESS_POOL_SIZE);
  const seconds = offered.map((ingredient) => ({ ingredient, options: optionsOf(ingredient) }));
  const text = HARNESS_MEAL_TEXT[data.locale];
  const meals = data.slots.map(({ slotIndex, proteinG: target, kcal: energy }) => {
    const rotation = slotIndex % Math.max(1, dense.length);
    const firsts = [...dense.slice(rotation), ...dense.slice(0, rotation)];
    for (const share of HARNESS_PRIMARY_PROTEIN_SHARES) {
      for (const first of firsts) {
        const primary = nearest(optionsOf(first), target * share);
        let best: { secondary: Option; error: number } | undefined;
        for (const second of seconds) {
          if (second.ingredient.id === first.id) continue;
          for (const secondary of second.options) {
            const proteinError = Math.abs(primary.proteinG + secondary.proteinG - target) / target;
            const energyError = Math.abs(primary.kcal + secondary.kcal - energy) / energy;
            if (
              proteinError > HARNESS_PROTEIN_TOLERANCE ||
              energyError > HARNESS_ENERGY_TOLERANCE
            ) {
              continue;
            }
            const error = proteinError + energyError;
            if (best === undefined || error < best.error) best = { secondary, error };
          }
        }
        if (best === undefined) continue;
        const portions = [primary, best.secondary].map(({ ingredientId, units, unitIndex }) => ({
          ingredientId,
          units,
          unitIndex,
        }));
        const total = primary.proteinG + best.secondary.proteinG;
        return { slotIndex, ...text, proteinEstimateG: Math.round(total), portions };
      }
    }
    throw new Error(`harness: no two ingredients reach ${target} g of protein and ${energy} kcal`);
  });
  return { meals };
}
