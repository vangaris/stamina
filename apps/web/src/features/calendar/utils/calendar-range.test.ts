import { CALENDAR_MAX_DAYS, daysBetween } from '@stamina/domain';
import { describe, expect, it } from 'vitest';
import { CalendarView } from '../enums/calendar-view';
import { calendarRange } from './calendar-range';

describe('calendarRange', () => {
  it('is the day itself for the Day view', () => {
    expect(calendarRange(CalendarView.Day, '2026-11-12')).toEqual({
      from: '2026-11-12',
      to: '2026-11-12',
    });
  });

  it('is Monday to Sunday for the Week view', () => {
    expect(calendarRange(CalendarView.Week, '2026-11-12')).toEqual({
      from: '2026-11-09',
      to: '2026-11-15',
    });
  });

  it('is the whole weeks that hold the month for the Month view', () => {
    expect(calendarRange(CalendarView.Month, '2026-11-12')).toEqual({
      from: '2026-10-26',
      to: '2026-12-06',
    });
  });

  it('never asks for more days than one read allows, in any month of a few years', () => {
    for (let month = 0; month < 48; month += 1) {
      const anchor = new Date(Date.UTC(2026, month, 15)).toISOString().slice(0, 10);
      const { from, to } = calendarRange(CalendarView.Month, anchor);
      expect(daysBetween(from, to) + 1).toBeLessThanOrEqual(CALENDAR_MAX_DAYS);
      expect((daysBetween(from, to) + 1) % 7).toBe(0);
    }
  });
});
