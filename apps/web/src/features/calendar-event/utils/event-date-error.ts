import { MAX_ACTIVITY_FUTURE_DAYS, MAX_PLANNED_EVENT_DAYS, daysBetween } from '@stamina/domain';
import { EventMessageKey } from '../enums/event-message-key.ts';

/**
 * Why a day cannot be planned, or `undefined` when it can: none chosen, or outside the range the
 * server takes (from yesterday, for a device clock behind UTC, to a year ahead). `today` and `date`
 * are `YYYY-MM-DD`.
 */
export function eventDateError(date: string, today: string): EventMessageKey | undefined {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return EventMessageKey.MissingDate;
  const offset = daysBetween(today, date);
  return offset < -MAX_ACTIVITY_FUTURE_DAYS || offset > MAX_PLANNED_EVENT_DAYS
    ? EventMessageKey.OutOfRange
    : undefined;
}
