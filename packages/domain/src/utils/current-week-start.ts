import { DAYS_IN_WEEK } from '../config.ts';
import { addDays } from './add-days.ts';

/**
 * The first day of the week a Program is in on `today`: the stored week that holds it. When none
 * does (the reveal week starts the day after it is made, and a repeated or restarted Block starts
 * tomorrow) it is the earliest week still to come, else the latest week stored. `null` when no
 * week is stored. Days are `YYYY-MM-DD` in UTC.
 */
export function currentWeekStart(weekStarts: readonly string[], today: string): string | null {
  if (weekStarts.length === 0) return null;
  const sorted = [...weekStarts].sort();
  const holding = sorted.filter(
    (start) => start <= today && addDays(start, DAYS_IN_WEEK - 1) >= today,
  );
  return holding.at(-1) ?? sorted.find((start) => start > today) ?? sorted.at(-1)!;
}
