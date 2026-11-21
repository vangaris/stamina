import { describe, expect, it } from 'vitest';
import { DayType } from '../enums/day-type.ts';
import { Intensity } from '../enums/intensity.ts';
import { SessionFocus } from '../enums/session-focus.ts';
import { SessionStatus } from '../enums/session-status.ts';
import type { CalendarActivityFact, CalendarSessionFact, CheckinFact } from '../types.ts';
import { buildCalendarCells } from './build-calendar-cells.ts';

const session = (date: string, id = `s-${date}`): CalendarSessionFact => ({
  id,
  date,
  focus: SessionFocus.Lower,
  minutes: 45,
  status: SessionStatus.Planned,
});
const activity = (
  date: string,
  intensity: Intensity,
  planned = true,
  id = `a-${date}`,
): CalendarActivityFact => ({ id, date, planned, intensity, eventKind: null });
const checkin = (date: string, answers: [number, number, number]): CheckinFact => ({
  id: `c-${date}`,
  date,
  sleep: answers[0],
  soreness: answers[1],
  energy: answers[2],
});
const cells = (
  extra: Partial<Parameters<typeof buildCalendarCells>[0]> = {},
  from = '2026-11-09',
  to = '2026-11-15',
) => buildCalendarCells({ from, to, sessions: [], activities: [], checkins: [], ...extra });

describe('buildCalendarCells', () => {
  it('makes one cell for each day from `from` to `to`, oldest first', () => {
    expect(cells().map(({ date }) => date)).toEqual([
      '2026-11-09',
      '2026-11-10',
      '2026-11-11',
      '2026-11-12',
      '2026-11-13',
      '2026-11-14',
      '2026-11-15',
    ]);
    expect(cells({}, '2026-11-09', '2026-11-09')).toHaveLength(1);
    expect(cells({}, '2026-11-10', '2026-11-09')).toEqual([]);
  });

  it('makes a day with nothing stored a rest day with no Session, Activities or poor Check-in', () => {
    expect(cells()[0]).toEqual({
      date: '2026-11-09',
      dayType: DayType.Rest,
      session: null,
      activities: [],
      poorCheckin: false,
    });
  });

  it('shows the day`s Session and makes it a Session day', () => {
    const [, tuesday] = cells({ sessions: [session('2026-11-10', 's1')] });
    expect(tuesday).toMatchObject({
      dayType: DayType.Session,
      session: { id: 's1', focus: SessionFocus.Lower, minutes: 45, status: SessionStatus.Planned },
    });
  });

  it('shows Activities, planned or logged, and lets the hardest decide the day type', () => {
    const [, tuesday, wednesday] = cells({
      sessions: [session('2026-11-10')],
      activities: [
        activity('2026-11-10', Intensity.Hard, false, 'a1'),
        activity('2026-11-10', Intensity.Easy, true, 'a2'),
        activity('2026-11-11', Intensity.Moderate),
      ],
    });
    expect(tuesday!.dayType).toBe(DayType.HardActivity);
    expect(tuesday!.activities).toEqual([
      { id: 'a1', planned: false, intensity: Intensity.Hard, eventKind: null },
      { id: 'a2', planned: true, intensity: Intensity.Easy, eventKind: null },
    ]);
    expect(wednesday!.dayType).toBe(DayType.Activity);
  });

  it('flags a poor Check-in on its own day only', () => {
    const made = cells({
      checkins: [checkin('2026-11-10', [1, 2, 5]), checkin('2026-11-11', [3, 3, 3])],
    });
    expect(made.map(({ poorCheckin }) => poorCheckin)).toEqual([
      false,
      true,
      false,
      false,
      false,
      false,
      false,
    ]);
  });

  it('ignores what is stored outside the range', () => {
    const made = cells({
      sessions: [session('2026-11-08'), session('2026-11-16')],
      activities: [activity('2026-11-08', Intensity.Hard)],
      checkins: [checkin('2026-11-16', [1, 1, 1])],
    });
    expect(made.every(({ dayType, poorCheckin }) => dayType === DayType.Rest && !poorCheckin)).toBe(
      true,
    );
  });

  it('shows the first Session of a day that holds two', () => {
    const [monday] = cells({
      sessions: [session('2026-11-09', 'first'), session('2026-11-09', 'second')],
    });
    expect(monday!.session!.id).toBe('first');
  });
});
