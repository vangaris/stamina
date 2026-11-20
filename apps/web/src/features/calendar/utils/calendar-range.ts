import { addDays, DAYS_IN_WEEK } from '@stamina/domain';
import { CalendarView } from '../enums/calendar-view.ts';
import { monthBounds } from './month-bounds.ts';
import { weekStartOf } from './week-start-of.ts';

/**
 * The days to ask the server for, both included, around `anchor` (`YYYY-MM-DD`): the day itself,
 * its Monday-to-Sunday week, or the whole weeks that hold its month (at most six, so never more
 * than the 42 days one read allows).
 */
export function calendarRange(view: CalendarView, anchor: string): { from: string; to: string } {
  if (view === CalendarView.Day) return { from: anchor, to: anchor };
  if (view === CalendarView.Week) {
    const from = weekStartOf(anchor);
    return { from, to: addDays(from, DAYS_IN_WEEK - 1) };
  }
  const { first, last } = monthBounds(anchor);
  return { from: weekStartOf(first), to: addDays(weekStartOf(last), DAYS_IN_WEEK - 1) };
}
