import { describe, expect, it } from 'vitest';
import { DEFAULT_SKELETON_LINES, MAX_SKELETON_LINES } from '../config.ts';
import { linesFor } from './lines-for.ts';

describe('linesFor', () => {
  it('draws the default number of lines when none is given', () => {
    expect(linesFor(undefined)).toHaveLength(DEFAULT_SKELETON_LINES);
  });

  it('draws as many lines as asked, within one and the maximum', () => {
    expect(linesFor(5)).toHaveLength(5);
    expect(linesFor(0)).toHaveLength(1);
    expect(linesFor(-3)).toHaveLength(1);
    expect(linesFor(100)).toHaveLength(MAX_SKELETON_LINES);
    expect(linesFor(2.9)).toHaveLength(2);
    expect(linesFor(Number.NaN)).toHaveLength(DEFAULT_SKELETON_LINES);
  });

  it('varies the widths so the block reads as text', () => {
    expect(new Set(linesFor(3)).size).toBeGreaterThan(1);
  });
});
