import { TrainingStyle } from '@stamina/domain';
import { describe, expect, it } from 'vitest';
import { NO_STYLE } from '../config.ts';
import { fromStyleChoice } from './from-style-choice.ts';

describe('fromStyleChoice', () => {
  it('reads a style, and no style from the empty value', () => {
    expect(fromStyleChoice(TrainingStyle.Hyrox)).toBe(TrainingStyle.Hyrox);
    expect(fromStyleChoice(NO_STYLE)).toBeUndefined();
  });
});
