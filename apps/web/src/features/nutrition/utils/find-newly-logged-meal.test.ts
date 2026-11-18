import { MealLogStatus, MealSlot } from '@stamina/domain';
import { describe, expect, it } from 'vitest';
import type { MealView } from '../types.ts';
import { findNewlyLoggedMeal } from './find-newly-logged-meal.ts';

const meal = (index: number, status: MealLogStatus | null): MealView => ({
  index,
  slot: MealSlot.Lunch,
  time: '13:00',
  title: `Dish ${index}`,
  note: undefined,
  suggestedByAi: false,
  portions: [],
  ingredientIds: [],
  macros: undefined,
  status,
});

describe('findNewlyLoggedMeal', () => {
  it('finds the meal that was just logged', () => {
    const before = [meal(0, null), meal(1, null)];
    const after = [meal(0, null), meal(1, MealLogStatus.Ate)];
    expect(findNewlyLoggedMeal(before, after)?.index).toBe(1);
  });

  it('finds a meal whose status changed to another one', () => {
    const before = [meal(0, MealLogStatus.Ate)];
    const after = [meal(0, MealLogStatus.Skipped)];
    expect(findNewlyLoggedMeal(before, after)?.index).toBe(0);
  });

  it('finds nothing when the statuses are the same, or one was cleared', () => {
    const logged = [meal(0, MealLogStatus.Ate)];
    expect(findNewlyLoggedMeal(logged, [meal(0, MealLogStatus.Ate)])).toBeUndefined();
    expect(findNewlyLoggedMeal(logged, [meal(0, null)])).toBeUndefined();
    expect(findNewlyLoggedMeal([], [meal(0, null)])).toBeUndefined();
  });
});
