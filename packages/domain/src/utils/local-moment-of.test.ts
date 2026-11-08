import { describe, expect, it } from 'vitest';
import { localMomentOf } from './local-moment-of.ts';

describe('localMomentOf', () => {
  it('reads the same instant as a different day and time in each zone', () => {
    const instant = new Date('2026-11-08T06:30:00Z');

    expect(localMomentOf(instant, 'UTC')).toEqual({ date: '2026-11-08', minutes: 6 * 60 + 30 });
    expect(localMomentOf(instant, 'Europe/Athens')).toEqual({
      date: '2026-11-08',
      minutes: 8 * 60 + 30,
    });
    expect(localMomentOf(instant, 'America/Los_Angeles')).toEqual({
      date: '2026-11-07',
      minutes: 22 * 60 + 30,
    });
    expect(localMomentOf(instant, 'Pacific/Auckland')).toEqual({
      date: '2026-11-08',
      minutes: 19 * 60 + 30,
    });
  });

  it('counts the hour after midnight as 0 to 59, never 24', () => {
    expect(localMomentOf(new Date('2026-11-07T22:05:00Z'), 'Europe/Athens')).toEqual({
      date: '2026-11-08',
      minutes: 5,
    });
  });

  it('follows daylight saving time: the clocks of Athens go back on 2026-10-25', () => {
    const summer = localMomentOf(new Date('2026-10-25T00:30:00Z'), 'Europe/Athens');
    const winter = localMomentOf(new Date('2026-10-25T01:30:00Z'), 'Europe/Athens');

    expect(summer).toEqual({ date: '2026-10-25', minutes: 3 * 60 + 30 });
    expect(winter).toEqual({ date: '2026-10-25', minutes: 3 * 60 + 30 });
  });
});
