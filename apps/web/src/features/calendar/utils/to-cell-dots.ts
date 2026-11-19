import { Intensity } from '@stamina/domain';
import type { CalendarCell } from '@stamina/contracts';
import { CalendarDot } from '../enums/calendar-dot.ts';

/**
 * The marks of one day for the Month view, always in this order: a Session, an Activity (a hard
 * one when any Activity of the day is hard), a low Check-in. A rest day has none.
 */
export function toCellDots(cell: CalendarCell): CalendarDot[] {
  const hard = cell.activities.some(({ intensity }) => intensity === Intensity.Hard);
  return [
    ...(cell.session === null ? [] : [CalendarDot.Session]),
    ...(cell.activities.length === 0
      ? []
      : [hard ? CalendarDot.HardActivity : CalendarDot.Activity]),
    ...(cell.poorCheckin ? [CalendarDot.LowCheckin] : []),
  ];
}
