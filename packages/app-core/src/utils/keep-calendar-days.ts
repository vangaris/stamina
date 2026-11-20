import type { Calendar } from '@stamina/contracts';
import { addDays } from '@stamina/domain';
import { CALENDAR_CACHE_DAYS } from '../config.ts';

/** The cells of `calendar` from `today` for `CALENDAR_CACHE_DAYS` days: what is kept for offline use (`YYYY-MM-DD`, UTC). */
export function keepCalendarDays(calendar: Calendar, today: string): Calendar {
  const last = addDays(today, CALENDAR_CACHE_DAYS - 1);
  return { cells: calendar.cells.filter(({ date }) => date >= today && date <= last) };
}
