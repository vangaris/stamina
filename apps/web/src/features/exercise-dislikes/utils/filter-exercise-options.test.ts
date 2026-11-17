import { describe, expect, it } from 'vitest';
import { filterExerciseOptions } from './filter-exercise-options.ts';

const OPTIONS = [
  { id: 'goblet-squat', label: 'Goblet squat' },
  { id: 'split-squat', label: 'Split squat' },
  { id: 'glute-bridge', label: 'Glute bridge' },
  { id: 'greek', label: 'Καθίσματα goblet' },
];

describe('filterExerciseOptions', () => {
  it('lists everything for nothing typed, keeping the order', () => {
    expect(filterExerciseOptions(OPTIONS, '  ').map(({ id }) => id)).toEqual(
      OPTIONS.map(({ id }) => id),
    );
  });

  it('keeps names that hold every word, in any order and any case', () => {
    expect(filterExerciseOptions(OPTIONS, 'SQUAT goblet').map(({ id }) => id)).toEqual([
      'goblet-squat',
    ]);
    expect(filterExerciseOptions(OPTIONS, 'squat').map(({ id }) => id)).toEqual([
      'goblet-squat',
      'split-squat',
    ]);
  });

  it('matches Greek without accents and finds nothing for a word that is not there', () => {
    expect(filterExerciseOptions(OPTIONS, 'καθισματα').map(({ id }) => id)).toEqual(['greek']);
    expect(filterExerciseOptions(OPTIONS, 'deadlift')).toEqual([]);
  });
});
