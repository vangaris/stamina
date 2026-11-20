import { MIN_STYLE_POOL } from '../config.ts';
import type { TrainingStyle } from '../enums/training-style.ts';
import type { PlannableExercise } from '../types.ts';

/**
 * The candidates of a main-strength slot once a training style is applied: those tagged with the
 * style when there are at least `MIN_STYLE_POOL` of them, else all of them (`fellBack`), so a thin
 * pool never repeats the same lifts or empties a slot. No style leaves the candidates as they are.
 */
export function stylePool<T extends PlannableExercise>(
  candidates: readonly T[],
  style: TrainingStyle | undefined,
): { pool: readonly T[]; fellBack: boolean } {
  if (style === undefined) return { pool: candidates, fellBack: false };
  const styled = candidates.filter((exercise) => exercise.styles?.includes(style));
  return styled.length >= MIN_STYLE_POOL
    ? { pool: styled, fellBack: false }
    : { pool: candidates, fellBack: true };
}
