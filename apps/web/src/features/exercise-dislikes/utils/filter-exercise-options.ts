import type { ExerciseOption } from '../types.ts';
import { foldSearch } from './fold-search.ts';

/**
 * The exercises whose name holds every word typed (any order, case and accents ignored), in the
 * order given. Nothing typed lists them all.
 */
export function filterExerciseOptions(
  options: readonly ExerciseOption[],
  query: string,
): ExerciseOption[] {
  const words = foldSearch(query).split(/\s+/).filter(Boolean);
  if (words.length === 0) return [...options];
  return options.filter(({ label }) => {
    const name = foldSearch(label);
    return words.every((word) => name.includes(word));
  });
}
