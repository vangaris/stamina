import { describe, expect, it } from 'vitest';
import { isInWeek4Window } from './is-in-week4-window.ts';

const created = new Date('2026-10-01T23:59:00.000Z');
const dayN = (day: number, time = '00:00:00.000Z') => {
  const date = new Date(created);
  date.setUTCDate(date.getUTCDate() + day - 1);
  return new Date(`${date.toISOString().slice(0, 10)}T${time}`);
};

describe('isInWeek4Window', () => {
  it('opens on day 22 and closes after day 28, counting the UTC day the profile was created as day 1', () => {
    expect(isInWeek4Window(created, dayN(21, '23:59:59.999Z'))).toBe(false);
    expect(isInWeek4Window(created, dayN(22))).toBe(true);
    expect(isInWeek4Window(created, dayN(28, '23:59:59.999Z'))).toBe(true);
    expect(isInWeek4Window(created, dayN(29))).toBe(false);
  });

  it('is closed before the profile existed', () => {
    expect(isInWeek4Window(created, new Date('2026-09-01T00:00:00.000Z'))).toBe(false);
  });
});
