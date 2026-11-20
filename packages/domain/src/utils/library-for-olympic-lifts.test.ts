import { describe, expect, it } from 'vitest';
import { OLYMPIC_LIFT_IDS } from '../config.ts';
import { MovementPattern } from '../enums/movement-pattern.ts';
import type { PlannableExercise } from '../types.ts';
import { libraryForOlympicLifts } from './library-for-olympic-lifts.ts';

const exercise = (id: string): PlannableExercise => ({
  id,
  movementPattern: MovementPattern.Hinge,
  rirSuitable: false,
  equipment: [],
  locations: [],
  slots: [],
  highLoadAreas: [],
});

describe('libraryForOlympicLifts', () => {
  const library = [exercise('barbell-deadlift'), ...OLYMPIC_LIFT_IDS.map(exercise)];

  it('drops the Olympic lifts until they are reviewed', () => {
    expect(libraryForOlympicLifts(library, false).map(({ id }) => id)).toEqual([
      'barbell-deadlift',
    ]);
  });

  it('keeps the whole library once they are reviewed', () => {
    expect(libraryForOlympicLifts(library, true)).toEqual(library);
  });
});
