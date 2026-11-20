import { describe, expect, it } from 'vitest';
import { monthBounds } from './month-bounds';

describe('monthBounds', () => {
  it('gives the first and the last day of the month', () => {
    expect(monthBounds('2026-11-17')).toEqual({ first: '2026-11-01', last: '2026-11-30' });
    expect(monthBounds('2026-12-31')).toEqual({ first: '2026-12-01', last: '2026-12-31' });
  });

  it('knows a leap February', () => {
    expect(monthBounds('2028-02-10').last).toBe('2028-02-29');
    expect(monthBounds('2027-02-10').last).toBe('2027-02-28');
  });
});
