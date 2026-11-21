import { describe, expect, it } from 'vitest';
import { TEMPLATES } from '../data/templates.ts';
import { CookingEffort } from '../enums/cooking-effort.ts';
import { matchesDislike } from './matches-dislike.ts';
import { pickTemplate } from './pick-template.ts';
import { templateIngredients } from './template-ingredients.ts';

const [first, second] = TEMPLATES.filter(
  (template) => template.slot === TEMPLATES[0]!.slot && template.effort === TEMPLATES[0]!.effort,
);
const input = (overrides = {}) => ({
  candidates: [first!, second!],
  effort: first!.effort as CookingEffort,
  dayNumber: 0,
  slotIndex: 0,
  slotsOfKind: 1,
  taken: new Set<string>(),
  ...overrides,
});
/** A food that is in the second template and not in the first. */
const onlyInSecond = templateIngredients(second!).find(
  (ingredient) => !matchesDislike(ingredient.names.en, first!),
)!;

describe('pickTemplate likes', () => {
  it('prefers a template with a liked food, whatever the rotation says', () => {
    for (const dayNumber of [0, 1, 2, 3]) {
      expect(pickTemplate(input({ dayNumber, likes: [onlyInSecond.names.en] }))!.id).toBe(
        second!.id,
      );
    }
  });

  it('is the same as before with no likes, or likes no template has', () => {
    for (const dayNumber of [0, 1, 2, 3]) {
      const plain = pickTemplate(input({ dayNumber }))!.id;
      expect(pickTemplate(input({ dayNumber, likes: [] }))!.id).toBe(plain);
      expect(pickTemplate(input({ dayNumber, likes: ['unobtainium'] }))!.id).toBe(plain);
    }
  });

  it('never gives a template the filters left out: only the candidates are weighed', () => {
    const only = input({ candidates: [first!], likes: [onlyInSecond.names.en] });

    expect(pickTemplate(only)!.id).toBe(first!.id);
  });
});
