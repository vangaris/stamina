import { NutritionStatus } from '@stamina/contracts';
import { MealLogStatus } from '@stamina/domain';
import { describe, expect, it } from 'vitest';
import { makeAiIdea, makeTemplateIdea } from '../testing/make-idea.ts';
import { makeReadyNutrition } from '../testing/make-ready-nutrition.ts';
import { needsIdeaRead } from './needs-idea-read.ts';

const day = makeReadyNutrition();
const withMeals = (ideas: ReturnType<typeof makeAiIdea>[], status: MealLogStatus | null = null) =>
  makeReadyNutrition({
    meals: day.meals.map((meal, i) => ({ ...meal, idea: ideas[i] ?? ideas[0]!, status })),
  });

describe('needsIdeaRead', () => {
  it('asks again while an open meal still shows a template', () => {
    expect(needsIdeaRead(withMeals([makeTemplateIdea(0)]))).toBe(true);
  });

  it('does not ask again once every open meal has an AI idea', () => {
    expect(needsIdeaRead(withMeals([makeAiIdea()]))).toBe(false);
  });

  it('ignores logged meals, and a day that is not ready', () => {
    expect(needsIdeaRead(withMeals([makeTemplateIdea(0)], MealLogStatus.Ate))).toBe(false);
    expect(needsIdeaRead({ status: NutritionStatus.Locked })).toBe(false);
    expect(needsIdeaRead({ status: NutritionStatus.Off })).toBe(false);
  });
});
