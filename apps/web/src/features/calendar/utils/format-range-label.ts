import type { Locale } from '@stamina/i18n';
import { DAY_HEADING_FORMAT, MONTH_HEADING_FORMAT, SHORT_DAY_FORMAT } from '../config.ts';
import { CalendarView } from '../enums/calendar-view.ts';
import { formatCalendarDate } from './format-calendar-date.ts';

/**
 * What the Calendar's heading says for the days on show: the full day for the Day view, the first
 * and last day for the Week view, the month and year for the Month view (the month of `anchor`,
 * not of the grid's first day, which may belong to the month before).
 */
export function formatRangeLabel(
  view: CalendarView,
  anchor: string,
  range: { from: string; to: string },
  locale: Locale,
): string {
  if (view === CalendarView.Day) return formatCalendarDate(anchor, locale, DAY_HEADING_FORMAT);
  if (view === CalendarView.Month) return formatCalendarDate(anchor, locale, MONTH_HEADING_FORMAT);
  return `${formatCalendarDate(range.from, locale, SHORT_DAY_FORMAT)} – ${formatCalendarDate(range.to, locale, SHORT_DAY_FORMAT)}`;
}
