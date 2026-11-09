import { MAX_NPS_SCORE, MIN_NPS_SCORE } from '@stamina/domain';
import { describe, expect, it } from 'vitest';
import { toNpsOptions } from './to-nps-options.ts';

describe('toNpsOptions', () => {
  it('has one chip per score, lowest first, labelled with the score', () => {
    const options = toNpsOptions();

    expect(options).toHaveLength(MAX_NPS_SCORE - MIN_NPS_SCORE + 1);
    expect(options[0]).toEqual({ value: MIN_NPS_SCORE, label: String(MIN_NPS_SCORE) });
    expect(options.at(-1)).toEqual({ value: MAX_NPS_SCORE, label: String(MAX_NPS_SCORE) });
  });
});
