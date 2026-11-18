import { IdeaSource } from '@stamina/domain';
import { NutritionStatus, type NutritionState } from '@stamina/contracts';

/**
 * Whether a day read with stored ideas only should be read again for the day's AI ideas: it is
 * ready and some meal not yet logged still shows a template. A day whose open meals all carry an
 * AI idea already has what the full read would bring, so it is not asked for twice.
 */
export function needsIdeaRead(state: NutritionState): boolean {
  if (state.status !== NutritionStatus.Ready) return false;
  return state.meals.some(({ idea, status }) => status === null && idea?.source !== IdeaSource.Ai);
}
