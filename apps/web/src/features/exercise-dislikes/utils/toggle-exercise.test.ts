import { MAX_EXERCISE_DISLIKES } from '@stamina/domain';
import { describe, expect, it } from 'vitest';
import { toggleExercise } from './toggle-exercise.ts';

describe('toggleExercise', () => {
  it('ticks a new one and unticks a ticked one, without changing the list given', () => {
    const start = ['a'];
    expect(toggleExercise(start, 'b')).toEqual(['a', 'b']);
    expect(toggleExercise(start, 'a')).toEqual([]);
    expect(start).toEqual(['a']);
  });

  it('stops ticking at the limit but still unticks', () => {
    const full = Array.from({ length: MAX_EXERCISE_DISLIKES }, (_, i) => `e${i}`);
    expect(toggleExercise(full, 'new')).toEqual(full);
    expect(toggleExercise(full, 'e0')).toHaveLength(MAX_EXERCISE_DISLIKES - 1);
  });
});
