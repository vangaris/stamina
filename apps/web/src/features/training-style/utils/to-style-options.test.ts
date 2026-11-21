import { TrainingStyle } from '@stamina/domain';
import { describe, expect, it } from 'vitest';
import { toStyleOptions } from './to-style-options.ts';

describe('toStyleOptions', () => {
  it('lists every style with its label', () => {
    const options = toStyleOptions((style) => `label:${style}`);

    expect(options.map(({ value }) => value)).toEqual(Object.values(TrainingStyle));
    expect(options[0]).toEqual({ value: TrainingStyle.SimpleGym, label: 'label:simple-gym' });
  });
});
