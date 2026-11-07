import {
  MEAL_IDEAS_HASH_STEP_CARBS_G,
  MEAL_IDEAS_HASH_STEP_KCAL,
  MEAL_IDEAS_HASH_STEP_PROTEIN_G,
  MEAL_IDEAS_PROMPT_VERSION,
} from './config.ts';
import type { MealIdeasHashInput } from './types.ts';

const rounded = (value: number, step: number): number => Math.round(value / step) * step;

/**
 * SHA-256 (64 hex characters) of what a day's meal ideas were made for: the eating pattern,
 * allergens, dislikes, cooking effort, meals per day, language and the slot targets rounded to a
 * few grams, plus the prompt version (a new prompt remakes the ideas). Lists the rules treat as
 * sets are sorted first. The day type is stored beside the hash, not in it. Web Crypto, so it
 * runs on Workers too.
 */
export async function hashMealIdeasInputs(input: MealIdeasHashInput): Promise<string> {
  const canonical = JSON.stringify([
    MEAL_IDEAS_PROMPT_VERSION,
    input.locale,
    input.pattern,
    input.effort,
    input.mealsPerDay,
    [...input.allergens].sort(),
    [...input.dislikes].sort(),
    input.slots.map((slot) => [
      slot.slot,
      rounded(slot.proteinG, MEAL_IDEAS_HASH_STEP_PROTEIN_G),
      rounded(slot.carbsG, MEAL_IDEAS_HASH_STEP_CARBS_G),
      rounded(slot.kcal, MEAL_IDEAS_HASH_STEP_KCAL),
    ]),
  ]);
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(canonical));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
}
