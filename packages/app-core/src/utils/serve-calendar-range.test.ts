import type { Calendar } from '@stamina/contracts';
import { DayType } from '@stamina/domain';
import { describe, expect, it } from 'vitest';
import { serveCalendarRange } from './serve-calendar-range.ts';

const cell = (date: string): Calendar['cells'][number] => ({
  date,
  dayType: DayType.Rest,
  session: null,
  activities: [],
  poorCheckin: false,
});
const KEPT: Calendar = { cells: ['2026-11-09', '2026-11-10', '2026-11-11'].map(cell) };

describe('serveCalendarRange', () => {
  it('answers the days asked for when every one is kept', () => {
    expect(serveCalendarRange(KEPT, '2026-11-10', '2026-11-11')).toEqual({
      cells: [cell('2026-11-10'), cell('2026-11-11')],
    });
  });

  it('answers nothing when any day is missing, so a gap never looks like rest days', () => {
    expect(serveCalendarRange(KEPT, '2026-11-11', '2026-11-12')).toBeUndefined();
    expect(serveCalendarRange(KEPT, '2026-11-08', '2026-11-09')).toBeUndefined();
  });

  it('answers nothing for nothing kept or a reversed range', () => {
    expect(serveCalendarRange(undefined, '2026-11-09', '2026-11-09')).toBeUndefined();
    expect(serveCalendarRange(KEPT, '2026-11-10', '2026-11-09')).toBeUndefined();
  });
});
