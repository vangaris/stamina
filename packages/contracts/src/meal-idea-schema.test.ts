import { IdeaSource } from '@stamina/domain';
import { describe, expect, it } from 'vitest';
import { mealIdeaSchema } from './meal-idea-schema.ts';

describe('mealIdeaSchema', () => {
  it('parses a template idea cached before AI ideas existed (no source, title or note)', () => {
    const cached = {
      templateId: 'oats-banana',
      portions: [{ ingredientId: 'banana', grams: 120 }],
      kcal: 400,
      proteinG: 20,
      carbsG: 60,
      fatG: 8,
    };

    expect(mealIdeaSchema.parse(cached)).toEqual({
      ...cached,
      source: IdeaSource.Template,
      title: null,
      note: null,
    });
  });

  it('keeps the source, title and note of an AI idea', () => {
    const idea = {
      source: IdeaSource.Ai,
      templateId: null,
      title: 'Egg and rice bowl',
      note: 'Boil the eggs and serve on the rice.',
      portions: [{ ingredientId: 'banana', grams: 120 }],
      kcal: 400,
      proteinG: 20,
      carbsG: 60,
      fatG: 8,
    };

    expect(mealIdeaSchema.parse(idea)).toEqual(idea);
  });
});
