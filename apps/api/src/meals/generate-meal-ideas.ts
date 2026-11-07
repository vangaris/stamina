import {
  allowedIngredients,
  validateMealIdea,
  MealIdeaProblem,
  type MealIdea,
} from '@stamina/domain';
import { AiCallStatus, AiPurpose, type AiGateway } from '../ai/index.ts';
import { buildMealIdeasPrompt } from './build-meal-ideas-prompt.ts';
import { MEAL_IDEAS_MAX_ATTEMPTS } from './config.ts';
import { AnotherIdeaProblem } from './enums/another-idea-problem.ts';
import { isSameMealIdea } from './is-same-meal-idea.ts';
import { mealIdeasAnswerSchema } from './meal-ideas-answer-schema.ts';
import type { GeneratedMealIdeas, MealIdeasSpec, ShownMealIdea } from './types.ts';

/**
 * Asks the AI for the meal ideas of `spec.slots` in one call, or returns `null` and the caller
 * serves templates and stores nothing. Each meal is judged on its own by `validateMealIdea`
 * (ingredients real and allowed, no allergen by id, the pattern, the dislikes, the never-advise
 * filter, protein within 30 % of the slot); the call is accepted only when every slot passes. Any
 * invalid slot refuses the answer and the whole call is made again, up to
 * `MEAL_IDEAS_MAX_ATTEMPTS` attempts while `withinBudget()` holds. When no attempt is fully valid
 * the slots that did pass in the attempt with the most of them are kept and the rest keep their
 * template (the result then has fewer ideas than slots, possibly none). `shown` is, per slot, the
 * idea the slot shows now ('another idea'): an answer for that slot that is the same meal (same
 * ingredients or same title) is refused like an invalid one. The result is `null`
 * only when no call reached the provider or the provider became unavailable, capped or switched
 * off with nothing usable so far: nothing was learned about the day, so the caller stores no
 * row. Every call, accepted or not, is logged by the gateway with the first problem code.
 */
export async function generateMealIdeas(
  gateway: AiGateway,
  userId: string,
  spec: MealIdeasSpec,
  withinBudget: () => boolean,
  shown: ReadonlyMap<number, ShownMealIdea> = new Map(),
): Promise<GeneratedMealIdeas | null> {
  const prompt = buildMealIdeasPrompt(spec);
  const allowedIngredientIds: ReadonlySet<string> = new Set(
    allowedIngredients(spec).map(({ id }) => id),
  );
  const targets = new Map(spec.slots.map(({ slotIndex, target }) => [slotIndex, target]));

  let best: GeneratedMealIdeas | null = null;
  let reachedProvider = false;
  for (let attempt = 0; attempt < MEAL_IDEAS_MAX_ATTEMPTS && withinBudget(); attempt += 1) {
    let valid = new Map<number, MealIdea>();
    const result = await gateway.run({
      userId,
      request: { purpose: AiPurpose.MealIdea, prompt, schema: mealIdeasAnswerSchema },
      check: ({ meals }) => {
        valid = new Map();
        let problem: MealIdeaProblem | AnotherIdeaProblem | null = null;
        for (const meal of meals) {
          const target = targets.get(meal.slotIndex);
          if (target === undefined || valid.has(meal.slotIndex)) {
            problem ??= MealIdeaProblem.Schema;
            continue;
          }
          const verdict = validateMealIdea({
            draft: meal,
            slot: target,
            pattern: spec.pattern,
            allergens: spec.allergens,
            dislikes: spec.dislikes,
            allowedIngredientIds,
          });
          if (!verdict.valid) {
            problem ??= verdict.problem;
            continue;
          }
          const already = shown.get(meal.slotIndex);
          if (already !== undefined && isSameMealIdea(already, verdict.idea)) {
            problem ??= AnotherIdeaProblem.SameAsShown;
            continue;
          }
          valid.set(meal.slotIndex, verdict.idea);
        }
        if (valid.size < targets.size) problem ??= MealIdeaProblem.Schema;
        return problem;
      },
    });

    if (result.status === AiCallStatus.Accepted) return { ideas: valid, model: result.model };
    if (result.status === AiCallStatus.Rejected) {
      reachedProvider = true;
      if (valid.size > (best?.ideas.size ?? 0)) best = { ideas: valid, model: result.model };
    } else if (result.status === AiCallStatus.Failed) {
      reachedProvider = true;
    } else {
      return best;
    }
  }
  return best ?? (reachedProvider ? { ideas: new Map(), model: null } : null);
}
