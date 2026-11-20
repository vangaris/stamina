import { OLYMPIC_LIFT_IDS } from '../config.ts';
import type { PlannableExercise } from '../types.ts';

/**
 * The library the engine plans from: without the Olympic lifts unless a physio has reviewed them
 * (`reviewed`). Pure, so the one switch (`OLYMPIC_LIFTS_REVIEWED`) is the caller's to pass in.
 */
export function libraryForOlympicLifts<T extends PlannableExercise>(
  library: readonly T[],
  reviewed: boolean,
): readonly T[] {
  return reviewed ? library : library.filter(({ id }) => !OLYMPIC_LIFT_IDS.includes(id));
}
