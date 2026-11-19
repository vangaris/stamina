import { addDays } from '@stamina/domain';

/** The first and last day of the month that holds `date` (`YYYY-MM-DD`, UTC). */
export function monthBounds(date: string): { first: string; last: string } {
  const first = `${date.slice(0, 8)}01`;
  const next = new Date(`${first}T00:00:00Z`);
  next.setUTCMonth(next.getUTCMonth() + 1);
  return { first, last: addDays(next.toISOString().slice(0, 10), -1) };
}
