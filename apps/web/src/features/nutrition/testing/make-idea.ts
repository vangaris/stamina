import { IdeaSource, TEMPLATES } from '@stamina/domain';
import type { ReadyNutrition } from '../types.ts';

type Idea = NonNullable<ReadyNutrition['meals'][number]['idea']>;

/** A template idea for the dish at `templateIndex`, the way the server sends it. */
export function makeTemplateIdea(templateIndex = 0, overrides: Partial<Idea> = {}): Idea {
  const template = TEMPLATES[templateIndex]!;
  return {
    source: IdeaSource.Template,
    templateId: template.id,
    title: null,
    note: null,
    portions: template.ingredients.map(({ ingredientId, grams }) => ({ ingredientId, grams })),
    kcal: 450,
    proteinG: 28,
    carbsG: 52,
    fatG: 14,
    ...overrides,
  };
}

/** An AI idea: it has its own title and note and no template. */
export function makeAiIdea(overrides: Partial<Idea> = {}): Idea {
  return {
    ...makeTemplateIdea(0),
    source: IdeaSource.Ai,
    templateId: null,
    title: 'Lemon chicken bowl',
    note: 'Grill the chicken and serve it over rice.',
    ...overrides,
  };
}
