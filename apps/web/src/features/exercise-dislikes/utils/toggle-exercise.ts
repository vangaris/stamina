import { MAX_EXERCISE_DISLIKES } from '@stamina/domain';

/**
 * The ids with one ticked or unticked. Unticking always works; ticking a new one stops at
 * `MAX_EXERCISE_DISLIKES` and a repeat changes nothing.
 */
export function toggleExercise(selected: readonly string[], id: string): string[] {
  if (selected.includes(id)) return selected.filter((item) => item !== id);
  if (selected.length >= MAX_EXERCISE_DISLIKES) return [...selected];
  return [...selected, id];
}
