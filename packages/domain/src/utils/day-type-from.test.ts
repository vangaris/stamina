import { describe, expect, it } from 'vitest';
import { DayType } from '../enums/day-type.ts';
import { dayTypeFrom } from './day-type-from.ts';

describe('dayTypeFrom', () => {
  it('is rest with nothing planned', () => {
    expect(dayTypeFrom({ activities: [], hasSession: false })).toBe(DayType.Rest);
  });

  it('is a Session day with only a Session', () => {
    expect(dayTypeFrom({ activities: [], hasSession: true })).toBe(DayType.Session);
  });

  it('lets an Activity outrank a Session, and a hard one outrank an easy one', () => {
    expect(dayTypeFrom({ activities: [{ hard: false }], hasSession: true })).toBe(DayType.Activity);
    expect(dayTypeFrom({ activities: [{ hard: false }, { hard: true }], hasSession: true })).toBe(
      DayType.HardActivity,
    );
  });
});
