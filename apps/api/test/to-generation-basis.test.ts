import { TrainingStyle, type GenerateWeekInput } from '@stamina/domain';
import { describe, expect, it } from 'vitest';
import { toGenerationBasis } from '../src/adaptations/to-generation-basis.ts';

const input = { goal: 'x', library: [], equipment: [] } as unknown as GenerateWeekInput;

describe('toGenerationBasis', () => {
  it('carries the likes and the training style, so a repeated week plans from them too', () => {
    const basis = toGenerationBasis({
      ...input,
      likedExerciseIds: ['pullups'],
      trainingStyle: TrainingStyle.Calisthenics,
    });

    expect(basis.likedExerciseIds).toEqual(['pullups']);
    expect(basis.trainingStyle).toBe(TrainingStyle.Calisthenics);
  });

  it('leaves them out when the person has none', () => {
    const basis = toGenerationBasis(input);

    expect('likedExerciseIds' in basis).toBe(false);
    expect('trainingStyle' in basis).toBe(false);
  });
});
