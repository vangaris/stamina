import { addDays, DAYS_IN_WEEK } from '@stamina/domain';
import type { CalendarDirection } from '../enums/calendar-direction.ts';
import { CalendarView } from '../enums/calendar-view.ts';
import { monthBounds } from './month-bounds.ts';

/**
 * `anchor` (`YYYY-MM-DD`) moved one day, one week or one month in `direction`. A month moves to
 * the first of the neighbouring month, so a short month never lands on a day that is not there.
 */
export function shiftCalendarAnchor(
  view: CalendarView,
  anchor: string,
  direction: CalendarDirection,
): string {
  if (view === CalendarView.Day) return addDays(anchor, direction);
  if (view === CalendarView.Week) return addDays(anchor, direction * DAYS_IN_WEEK);
  const { first, last } = monthBounds(anchor);
  return direction > 0 ? addDays(last, 1) : monthBounds(addDays(first, -1)).first;
}
