import { IdeaSource, type MealIdea } from '@stamina/domain';
import type { StoredMealIdea } from '@stamina/contracts';

/**
 * What is kept of an idea that deviates from the rules' template: an AI idea in full, a template
 * as its id only (scaled to the slot again on every read, so it follows the day's targets).
 * `null` for an idea that is a template with no id (never made).
 */
export function toStoredIdea(idea: MealIdea): StoredMealIdea | null {
  if (idea.source === IdeaSource.Ai) {
    if (idea.title === null || idea.note === null) return null;
    return {
      source: IdeaSource.Ai,
      title: idea.title,
      note: idea.note,
      portions: idea.portions,
      kcal: idea.kcal,
      proteinG: idea.proteinG,
      carbsG: idea.carbsG,
      fatG: idea.fatG,
    };
  }
  return idea.templateId === null
    ? null
    : { source: IdeaSource.Template, templateId: idea.templateId };
}
