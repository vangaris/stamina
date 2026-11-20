import { describe, expect, it } from 'vitest';
import { weekStartOf } from './week-start-of';

describe('weekStartOf', () => {
  it('is the Monday of the week that holds the day', () => {
    // 2026-11-09 is a Monday.
    expect(weekStartOf('2026-11-09')).toBe('2026-11-09');
    expect(weekStartOf('2026-11-12')).toBe('2026-11-09');
    expect(weekStartOf('2026-11-15')).toBe('2026-11-09');
    expect(weekStartOf('2026-11-16')).toBe('2026-11-16');
  });

  it('crosses a month and a year end', () => {
    expect(weekStartOf('2026-12-01')).toBe('2026-11-30');
    expect(weekStartOf('2027-01-01')).toBe('2026-12-28');
  });
});
