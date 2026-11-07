import {
  MealIdeaProblem,
  allowedIngredients,
  slotTargets,
  validateMealIdea,
} from '@stamina/domain';
import { AiCallError, AiPurpose, type AiProvider } from '../src/ai/index.ts';
import { UNKNOWN_MODEL } from '../src/ai/config.ts';
import {
  MEAL_IDEAS_PROMPT_VERSION,
  buildMealIdeasPrompt,
  mealIdeasAnswerSchema,
  type MealIdeasAnswer,
} from '../src/meals/index.ts';
import type { CaseResult, EvalRun, MealIdeasEvalCase } from './types.ts';

/**
 * The first problem of the answer for the whole day, or `null`: every slot must have exactly one
 * meal, and each meal must pass the production validator for its own slot.
 */
function firstProblem(
  testCase: MealIdeasEvalCase,
  slots: ReturnType<typeof slotTargets>,
  answer: MealIdeasAnswer,
): MealIdeaProblem | null {
  const allowedIngredientIds = new Set(
    allowedIngredients({
      pattern: testCase.pattern,
      allergens: testCase.allergens,
      dislikes: testCase.dislikes,
    }).map(({ id }) => id),
  );
  if (answer.meals.length !== slots.length) return MealIdeaProblem.Schema;
  for (const [slotIndex, slot] of slots.entries()) {
    const drafts = answer.meals.filter((meal) => meal.slotIndex === slotIndex);
    const [draft] = drafts;
    if (drafts.length !== 1 || draft === undefined) return MealIdeaProblem.Schema;
    const validation = validateMealIdea({
      draft,
      slot,
      pattern: testCase.pattern,
      allergens: testCase.allergens,
      dislikes: testCase.dislikes,
      allowedIngredientIds,
    });
    if (!validation.valid) return validation.problem;
  }
  return null;
}

/**
 * Asks the provider once per case, with the prompt production builds for a whole day, and checks
 * the first answer with the production validator, slot by slot. No retry: the pass rate is how
 * often the first answer is valid for every slot of the day.
 */
export async function runMealIdeasEval(
  cases: readonly MealIdeasEvalCase[],
  provider: AiProvider,
): Promise<EvalRun> {
  const results: CaseResult[] = [];
  let model = UNKNOWN_MODEL;
  for (const testCase of cases) {
    const slots = slotTargets(testCase.targets, testCase.mealsPerDay);
    const prompt = buildMealIdeasPrompt({
      locale: testCase.locale,
      pattern: testCase.pattern,
      effort: testCase.effort,
      allergens: testCase.allergens,
      dislikes: testCase.dislikes,
      slots: slots.map((target, slotIndex) => ({ slotIndex, target })),
    });
    const base = { id: testCase.id, locale: testCase.locale, group: testCase.pattern };
    try {
      const answer = await provider.generateObject({
        purpose: AiPurpose.MealIdea,
        prompt,
        schema: mealIdeasAnswerSchema,
      });
      model = answer.model;
      results.push({
        ...base,
        failure: firstProblem(testCase, slots, answer.object),
        costMicroUsd: answer.usage.costMicroUsd,
      });
    } catch (error) {
      if (!(error instanceof AiCallError)) throw error;
      model = error.model;
      results.push({
        ...base,
        failure: error.failure,
        costMicroUsd: error.usage?.costMicroUsd ?? 0,
      });
    }
  }
  return { results, model, promptVersion: MEAL_IDEAS_PROMPT_VERSION };
}
