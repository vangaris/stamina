import { describe, expect, it } from 'vitest';
import { currentWeekStart } from './current-week-start.ts';

const STARTS = ['2026-11-16', '2026-11-02', '2026-11-09', '2026-11-23'];

describe('currentWeekStart', () => {
  it('is the week that holds today, whichever day of it', () => {
    expect(currentWeekStart(STARTS, '2026-11-09')).toBe('2026-11-09');
    expect(currentWeekStart(STARTS, '2026-11-15')).toBe('2026-11-09');
    expect(currentWeekStart(STARTS, '2026-11-16')).toBe('2026-11-16');
  });

  it('is the earliest week still to come when none holds today', () => {
    expect(currentWeekStart(STARTS, '2026-11-01')).toBe('2026-11-02');
    expect(currentWeekStart(['2026-11-02', '2026-11-23'], '2026-11-12')).toBe('2026-11-23');
  });

  it('is the latest week once every stored week is over', () => {
    expect(currentWeekStart(STARTS, '2027-01-01')).toBe('2026-11-23');
  });

  it('is null when nothing is stored', () => {
    expect(currentWeekStart([], '2026-11-11')).toBeNull();
  });
});
