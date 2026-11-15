import { describe, expect, it } from 'vitest';
import { clampIndex } from './clamp-index.ts';

describe('clampIndex', () => {
  it('keeps an index that is in range', () => {
    expect(clampIndex(2, 5)).toBe(2);
  });

  it('pulls a negative or too large index back to the ends', () => {
    expect(clampIndex(-3, 5)).toBe(0);
    expect(clampIndex(9, 5)).toBe(4);
  });

  it('is 0 with no slides and drops fractions', () => {
    expect(clampIndex(3, 0)).toBe(0);
    expect(clampIndex(1.9, 5)).toBe(1);
  });
});
