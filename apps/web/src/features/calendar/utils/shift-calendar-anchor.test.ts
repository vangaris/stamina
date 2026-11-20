import { describe, expect, it } from 'vitest';
import { CalendarDirection } from '../enums/calendar-direction';
import { CalendarView } from '../enums/calendar-view';
import { shiftCalendarAnchor } from './shift-calendar-anchor';

const { Previous, Next } = CalendarDirection;

describe('shiftCalendarAnchor', () => {
  it('moves a day', () => {
    expect(shiftCalendarAnchor(CalendarView.Day, '2026-11-30', Next)).toBe('2026-12-01');
    expect(shiftCalendarAnchor(CalendarView.Day, '2026-12-01', Previous)).toBe('2026-11-30');
  });

  it('moves a week', () => {
    expect(shiftCalendarAnchor(CalendarView.Week, '2026-11-12', Next)).toBe('2026-11-19');
    expect(shiftCalendarAnchor(CalendarView.Week, '2026-11-12', Previous)).toBe('2026-11-05');
  });

  it('moves a month to the first of the neighbouring month', () => {
    expect(shiftCalendarAnchor(CalendarView.Month, '2026-01-31', Next)).toBe('2026-02-01');
    expect(shiftCalendarAnchor(CalendarView.Month, '2026-03-31', Previous)).toBe('2026-02-01');
    expect(shiftCalendarAnchor(CalendarView.Month, '2026-12-15', Next)).toBe('2027-01-01');
    expect(shiftCalendarAnchor(CalendarView.Month, '2027-01-15', Previous)).toBe('2026-12-01');
  });
});
