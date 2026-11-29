import { TrainingStyle } from '@stamina/domain';
import { describe, expect, it } from 'vitest';
import { NO_STYLE } from '../config.ts';
import { toStyleOptions } from './to-style-options.ts';

describe('toStyleOptions', () => {
  it('offers no style first, then every style with its label', () => {
    const options = toStyleOptions((style) => `label:${style}`, 'none');

    expect(options[0]).toEqual({ value: NO_STYLE, label: 'none' });
    expect(options.slice(1).map(({ value }) => value)).toEqual(Object.values(TrainingStyle));
    expect(options[1]).toEqual({ value: TrainingStyle.SimpleGym, label: 'label:simple-gym' });
  });
});
