import {
  IdeaSource,
  allowedIngredients,
  eligibleTemplates,
  getTemplate,
  scaleTemplate,
  type MealIdea,
} from '@stamina/domain';
import { isMealIdeaDayCurrent } from './is-meal-idea-day-current.ts';
import type { ResolveMealIdeasInput } from './types.ts';

/**
 * The idea shown for each slot: the stored one where there is one that still applies, else the
 * rules' template. A stored idea applies while the row was made for the day's type and inputs, or
 * for a slot the person has logged (what they saw stays what they saw). Whatever applies is
 * checked again against the person's food setup as it is now: an AI idea must use only
 * ingredients still allowed (no allergen, no dislike, the pattern's origins), and a stored
 * template must still be eligible for the slot; otherwise the rules' template is shown. So a
 * food setting changed since the idea was made can never put an avoided ingredient on screen.
 * A row made for another number of meals is ignored.
 */
export function resolveMealIdeas(input: ResolveMealIdeasInput): (MealIdea | null)[] {
  const { stored, slots } = input;
  const usable =
    stored !== undefined && stored.ideas.length === slots.length
      ? stored.ideas
      : slots.map(() => null);
  const current =
    stored !== undefined && isMealIdeaDayCurrent(stored, input.dayType, input.inputsHash);
  const allowed = new Set(allowedIngredients(input).map(({ id }) => id));

  return slots.map((slot, index) => {
    const fallback = input.templateIdeas[index] ?? null;
    const entry = usable[index];
    if (!entry || !(current || input.logged.has(index))) return fallback;

    if (entry.source === IdeaSource.Ai) {
      return entry.portions.every(({ ingredientId }) => allowed.has(ingredientId))
        ? { ...entry, templateId: null }
        : fallback;
    }
    const template = getTemplate(entry.templateId);
    const eligible =
      template !== undefined &&
      eligibleTemplates(input, slot.slot).some(({ id }) => id === template.id);
    return template !== undefined && eligible ? scaleTemplate(template, slot) : fallback;
  });
}
