import { saveExerciseDislikes, type Mediator } from '@stamina/app-core';
import type { PendingPicksStore } from '../types.ts';

/**
 * Saves the exercises held from onboarding, now that the health-data consent exists, and forgets
 * them once the server has them. Nothing held sends nothing. A failed save (offline, a server
 * error) keeps them held for the next try and never throws, so it cannot stop the screen that
 * called it; the person can always set the list in Settings. Answers whether nothing is left held.
 */
export async function flushPendingPicks(
  mediator: Mediator,
  store: PendingPicksStore,
): Promise<boolean> {
  const exerciseIds = store.read();
  if (exerciseIds.length === 0) return true;
  try {
    await mediator.send(saveExerciseDislikes({ exerciseIds }));
  } catch {
    return false;
  }
  store.clear();
  return true;
}
