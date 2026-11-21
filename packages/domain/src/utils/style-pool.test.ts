import { describe, expect, it } from 'vitest';
import { MIN_STYLE_POOL } from '../config.ts';
import { MovementPattern } from '../enums/movement-pattern.ts';
import { TrainingStyle } from '../enums/training-style.ts';
import type { PlannableExercise } from '../types.ts';
import { stylePool } from './style-pool.ts';

const exercise = (id: string, styles?: TrainingStyle[]): PlannableExercise => ({
  id,
  movementPattern: MovementPattern.Pull,
  rirSuitable: true,
  equipment: [],
  locations: [],
  slots: [],
  highLoadAreas: [],
  ...(styles ? { styles } : {}),
});

describe('stylePool', () => {
  const styled = Array.from({ length: MIN_STYLE_POOL }, (_, i) =>
    exercise(`styled-${i}`, [TrainingStyle.Calisthenics]),
  );
  const plain = [exercise('plain'), exercise('other-style', [TrainingStyle.Hyrox])];

  it('leaves the candidates alone without a style', () => {
    expect(stylePool([...styled, ...plain], undefined)).toEqual({
      pool: [...styled, ...plain],
      fellBack: false,
    });
  });

  it('keeps only the styled exercises when there are enough', () => {
    const result = stylePool([...styled, ...plain], TrainingStyle.Calisthenics);
    expect(result.pool).toEqual(styled);
    expect(result.fellBack).toBe(false);
  });

  it('falls back to every candidate when the styled pool is below the minimum', () => {
    const thin = [...styled.slice(0, MIN_STYLE_POOL - 1), ...plain];
    const result = stylePool(thin, TrainingStyle.Calisthenics);
    expect(result.pool).toEqual(thin);
    expect(result.fellBack).toBe(true);
  });
});
