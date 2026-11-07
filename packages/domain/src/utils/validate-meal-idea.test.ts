import { describe, expect, it } from 'vitest';
import { Allergen } from '../enums/allergen.ts';
import { EatingPattern } from '../enums/eating-pattern.ts';
import { MealIdeaProblem } from '../enums/meal-idea-problem.ts';
import { MealSlot } from '../enums/meal-slot.ts';
import type { AiMealDraft, MealIdeaCheckInput, MealIdeaValidation } from '../types.ts';
import { allowedIngredients } from './allowed-ingredients.ts';
import { validateMealIdea } from './validate-meal-idea.ts';

const SLOT = { slot: MealSlot.Lunch, at: 12 * 60, proteinG: 45, carbsG: 80, kcal: 700 };

/** A fillet of chicken, two portions of rice and a spoon of olive oil: 45 g protein, 712 kcal. */
const CHICKEN_BOWL: AiMealDraft = {
  slotIndex: 0,
  title: 'Chicken and rice with olive oil',
  note: 'Grill the chicken and serve it over the rice.',
  proteinEstimateG: 45,
  portions: [
    { ingredientId: 'chicken-breast-cooked', units: 1, unitIndex: 0 },
    { ingredientId: 'rice-white-cooked', units: 2, unitIndex: 0 },
    { ingredientId: 'olive-oil', units: 1, unitIndex: 0 },
  ],
};

function check(
  draft: Partial<AiMealDraft>,
  person: Partial<Pick<MealIdeaCheckInput, 'pattern' | 'allergens' | 'dislikes' | 'slot'>> = {},
) {
  const eligibility = {
    pattern: person.pattern ?? EatingPattern.Everything,
    allergens: person.allergens ?? [],
    dislikes: person.dislikes ?? [],
  };
  return validateMealIdea({
    ...eligibility,
    draft: { ...CHICKEN_BOWL, ...draft },
    slot: person.slot ?? SLOT,
    allowedIngredientIds: new Set(allowedIngredients(eligibility).map(({ id }) => id)),
  });
}

function problemOf(result: MealIdeaValidation) {
  return result.valid ? undefined : result.problem;
}

describe('validateMealIdea text and energy', () => {
  it('accepts a plain meal and recomputes its numbers', () => {
    const result = check({});
    expect(result.valid).toBe(true);
    if (result.valid) expect(result.idea.kcal).toBe(712);
  });

  it('refuses a title that names an allergen the ids do not show', () => {
    const peanut = { allergens: [Allergen.Peanuts] };
    expect(problemOf(check({ title: 'Peanut noodles' }, peanut))).toBe(
      MealIdeaProblem.AllergenText,
    );
    expect(problemOf(check({ title: 'Φυστικοβούτυρο και ρύζι' }, peanut))).toBe(
      MealIdeaProblem.AllergenText,
    );
  });

  it('refuses a note that names a food made of the allergen', () => {
    const milk = { allergens: [Allergen.Milk] };
    expect(problemOf(check({ note: 'Fry the chicken in butter.' }, milk))).toBe(
      MealIdeaProblem.AllergenText,
    );
    expect(problemOf(check({ note: 'Τηγανίστε το κοτόπουλο σε βούτυρο.' }, milk))).toBe(
      MealIdeaProblem.AllergenText,
    );
    expect(problemOf(check({ note: 'Add a cheese sauce.' }, { allergens: [Allergen.Milk] }))).toBe(
      MealIdeaProblem.AllergenText,
    );
  });

  it('refuses the name of an ingredient left out for an allergen', () => {
    expect(
      problemOf(
        check({ note: 'Finish with a little sesame oil.' }, { allergens: [Allergen.Sesame] }),
      ),
    ).toBe(MealIdeaProblem.AllergenText);
  });

  it('only applies the allergens the person has', () => {
    expect(check({ title: 'Peanut noodles' }, { allergens: [Allergen.Milk] }).valid).toBe(true);
  });

  it('does not take an offered ingredient for an excluded one that shares a word', () => {
    expect(check({}, { allergens: [Allergen.Sesame] }).valid).toBe(true);
    expect(check({ note: 'Drizzle olive oil.' }, { allergens: [Allergen.Sesame] }).valid).toBe(
      true,
    );
    expect(check({ note: 'Serve with almond milk.' }, { allergens: [Allergen.Milk] }).valid).toBe(
      true,
    );
    expect(
      check({ title: 'A high-protein bowl' }, { allergens: [Allergen.Peanuts, Allergen.Milk] })
        .valid,
    ).toBe(true);
  });

  it('refuses text that names food the eating pattern excludes', () => {
    const lentils: Partial<AiMealDraft> = {
      title: 'Lentils with chicken breast',
      proteinEstimateG: 22,
      portions: [
        { ingredientId: 'lentils-brown-cooked', units: 1, unitIndex: 0 },
        { ingredientId: 'rice-white-cooked', units: 1, unitIndex: 0 },
      ],
    };
    const vegetarian = {
      pattern: EatingPattern.Vegetarian,
      slot: { ...SLOT, proteinG: 22, kcal: 430 },
    };
    expect(problemOf(check(lentils, vegetarian))).toBe(MealIdeaProblem.Origin);
    expect(check({ ...lentils, title: 'Lentils with rice' }, vegetarian).valid).toBe(true);
  });

  it('refuses text that names a dislike, stem tolerant, but not another food of the same word', () => {
    expect(
      problemOf(check({ title: 'Chicken with mushroom rice' }, { dislikes: ['mushrooms'] })),
    ).toBe(MealIdeaProblem.DislikeText);
    expect(problemOf(check({ note: 'Serve with ντομάτες.' }, { dislikes: ['ντομάτα'] }))).toBe(
      MealIdeaProblem.DislikeText,
    );
    expect(check({}, { dislikes: ['olives'] }).valid).toBe(true);
    expect(check({ note: 'Cooked with olive oil.' }, { dislikes: ['green olives'] }).valid).toBe(
      true,
    );
  });

  it('refuses a meal whose energy is far from the slot, though protein fits', () => {
    const oily: Partial<AiMealDraft> = {
      title: 'Chicken in oil',
      portions: [
        { ingredientId: 'chicken-breast-cooked', units: 1, unitIndex: 0 },
        { ingredientId: 'olive-oil', units: 20, unitIndex: 0 },
      ],
    };
    expect(problemOf(check(oily, { slot: { ...SLOT, proteinG: 37, kcal: 700 } }))).toBe(
      MealIdeaProblem.EnergyOff,
    );
  });

  it('refuses a meal far below the slot energy', () => {
    expect(problemOf(check({}, { slot: { ...SLOT, kcal: 1500 } }))).toBe(MealIdeaProblem.EnergyOff);
  });
});
