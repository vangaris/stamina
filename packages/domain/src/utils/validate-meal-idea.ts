import {
  MEAL_IDEA_ENERGY_TOLERANCE,
  MEAL_IDEA_MAX_PORTIONS,
  MEAL_IDEA_MAX_UNITS,
  MEAL_IDEA_MIN_PORTIONS,
  MEAL_IDEA_PROTEIN_TOLERANCE,
  MEAL_IDEA_UNIT_STEP,
  MIN_PORTION_GRAMS,
} from '../config.ts';
import { IdeaSource } from '../enums/idea-source.ts';
import { MealIdeaProblem } from '../enums/meal-idea-problem.ts';
import type { MealIdea, MealIdeaCheckInput, MealIdeaValidation } from '../types.ts';
import { findExcludedFoodText } from './find-excluded-food-text.ts';
import { findNeverAdviseTerm } from './find-never-advise-term.ts';
import { getIngredient } from './get-ingredient.ts';
import { matchesDislike } from './matches-dislike.ts';
import { originsAllowedBy } from './origins-allowed-by.ts';

function invalid(problem: MealIdeaProblem): MealIdeaValidation {
  return { valid: false, problem };
}

/**
 * Checks one AI meal for one slot and, when it passes, builds the idea: grams are units times the
 * unit's grams (whole grams, at least 1) and every macro is recomputed from the ingredients, so the
 * AI's own numbers are only compared, never stored. Allergens and dislikes are judged from the
 * ingredient ids and from the foods the title and note name. Energy and protein must be near the
 * slot's targets; carbs and fat are left free. Returns a problem code, never text.
 */
export function validateMealIdea(input: MealIdeaCheckInput): MealIdeaValidation {
  const { draft, slot } = input;
  if (!Number.isFinite(draft.proteinEstimateG)) return invalid(MealIdeaProblem.Schema);
  if (
    draft.portions.length < MEAL_IDEA_MIN_PORTIONS ||
    draft.portions.length > MEAL_IDEA_MAX_PORTIONS
  ) {
    return invalid(MealIdeaProblem.PortionCount);
  }

  const origins = new Set(originsAllowedBy(input.pattern));
  const avoided = new Set(input.allergens);
  const seen = new Set<string>();
  const idea: MealIdea = {
    source: IdeaSource.Ai,
    templateId: null,
    title: draft.title.trim(),
    note: draft.note.trim(),
    portions: [],
    kcal: 0,
    proteinG: 0,
    carbsG: 0,
    fatG: 0,
  };
  let protein = 0;

  for (const portion of draft.portions) {
    const ingredient = getIngredient(portion.ingredientId);
    if (!ingredient) return invalid(MealIdeaProblem.UnknownIngredient);
    if (seen.has(ingredient.id)) return invalid(MealIdeaProblem.Duplicate);
    seen.add(ingredient.id);
    if (ingredient.allergens.some((allergen) => avoided.has(allergen))) {
      return invalid(MealIdeaProblem.Allergen);
    }
    if (!origins.has(ingredient.origin)) return invalid(MealIdeaProblem.Origin);
    if (input.dislikes.some((dislike) => matchesDislike(dislike, ingredient))) {
      return invalid(MealIdeaProblem.Dislike);
    }
    if (!input.allowedIngredientIds.has(ingredient.id)) return invalid(MealIdeaProblem.NotAllowed);

    const unit = ingredient.units[portion.unitIndex];
    if (
      !unit ||
      !Number.isInteger(portion.unitIndex) ||
      !(portion.units > 0) ||
      portion.units > MEAL_IDEA_MAX_UNITS ||
      !Number.isInteger(portion.units / MEAL_IDEA_UNIT_STEP)
    ) {
      return invalid(MealIdeaProblem.Schema);
    }
    const grams = Math.max(MIN_PORTION_GRAMS, Math.round(portion.units * unit.grams));
    idea.portions.push({ ingredientId: ingredient.id, grams });
    const per100g = ingredient.per100g;
    idea.kcal += (per100g.kcal * grams) / 100;
    protein += (per100g.proteinG * grams) / 100;
    idea.carbsG += (per100g.carbsG * grams) / 100;
    idea.fatG += (per100g.fatG * grams) / 100;
  }

  if (!idea.title || !idea.note) return invalid(MealIdeaProblem.TextEmpty);
  if (findNeverAdviseTerm(idea.title) || findNeverAdviseTerm(idea.note)) {
    return invalid(MealIdeaProblem.NeverAdvise);
  }
  for (const text of [idea.title, idea.note]) {
    const excluded = findExcludedFoodText(text, input);
    if (excluded) return invalid(excluded);
  }

  const low = slot.proteinG * (1 - MEAL_IDEA_PROTEIN_TOLERANCE);
  const high = slot.proteinG * (1 + MEAL_IDEA_PROTEIN_TOLERANCE);
  if (draft.proteinEstimateG < low || draft.proteinEstimateG > high) {
    return invalid(MealIdeaProblem.EstimateOff);
  }
  if (protein < low) return invalid(MealIdeaProblem.ProteinLow);
  if (protein > high) return invalid(MealIdeaProblem.ProteinHigh);
  if (
    idea.kcal < slot.kcal * (1 - MEAL_IDEA_ENERGY_TOLERANCE) ||
    idea.kcal > slot.kcal * (1 + MEAL_IDEA_ENERGY_TOLERANCE)
  ) {
    return invalid(MealIdeaProblem.EnergyOff);
  }

  idea.kcal = Math.round(idea.kcal);
  idea.proteinG = Math.round(protein);
  idea.carbsG = Math.round(idea.carbsG);
  idea.fatG = Math.round(idea.fatG);
  return { valid: true, idea };
}
