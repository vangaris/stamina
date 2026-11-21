import { Intensity } from '../enums/intensity.ts';
import type { BuildCalendarCellsInput, CalendarCell } from '../types.ts';
import { addDays } from './add-days.ts';
import { dayTypeFrom } from './day-type-from.ts';
import { daysBetween } from './days-between.ts';
import { isPoorCheckin } from './is-poor-checkin.ts';

/**
 * One cell for every day from `from` to `to` inclusive, oldest first (none when `to` is before
 * `from`): the day's Session, its Activities (logged and planned, in the order given), the day
 * type the meals use, and whether the day's Check-in was poor. Pure; it only arranges what it is
 * given, so a day with nothing stored is a rest day.
 */
export function buildCalendarCells({
  from,
  to,
  sessions,
  activities,
  checkins,
}: BuildCalendarCellsInput): CalendarCell[] {
  const days = daysBetween(from, to) + 1;
  return Array.from({ length: Math.max(days, 0) }, (_, offset) => {
    const date = addDays(from, offset);
    const session = sessions.find((row) => row.date === date);
    const dayActivities = activities
      .filter((row) => row.date === date)
      .map(({ id, planned, intensity, eventKind }) => ({ id, planned, intensity, eventKind }));
    const checkin = checkins.find((row) => row.date === date);
    return {
      date,
      dayType: dayTypeFrom({
        activities: dayActivities.map(({ intensity }) => ({ hard: intensity === Intensity.Hard })),
        hasSession: session !== undefined,
      }),
      session:
        session === undefined
          ? null
          : {
              id: session.id,
              focus: session.focus,
              minutes: session.minutes,
              status: session.status,
            },
      activities: dayActivities,
      poorCheckin: checkin !== undefined && isPoorCheckin(checkin),
    };
  });
}
