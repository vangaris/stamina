import type { GenerateWeekInput, PlannableExercise } from '../types.ts';
import { generateWeek } from './generate-week.ts';

/**
 * The exercise library the engine plans from once the person's disliked exercises are left out.
 * A dislike is a preference, never a reason to refuse a Program or to empty a slot: when the
 * library without them can no longer fill every Session (`generateWeek` returns `null`), the
 * whole library is used, so a safety exclusion or a thin equipment list always wins over taste.
 * `input` is what the week is planned from; its own `library` is not read, `library` is.
 */
export function libraryWithoutDislikes<T extends PlannableExercise>(
  input: Omit<GenerateWeekInput, 'library'>,
  library: readonly T[],
  dislikedIds: readonly string[],
): readonly T[] {
  if (dislikedIds.length === 0) return library;
  const disliked = new Set(dislikedIds);
  const kept = library.filter(({ id }) => !disliked.has(id));
  if (kept.length === library.length) return library;
  return generateWeek({ ...input, library: kept }) === null ? library : kept;
}
