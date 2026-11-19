import { addDays, DAYS_IN_WEEK } from '@stamina/domain';
import { DAYS_AFTER_MONDAY_OFFSET } from '../config.ts';

/** The Monday of the week that holds `date` (`YYYY-MM-DD`, UTC); a Monday is its own. */
export function weekStartOf(date: string): string {
  const sundayFirst = new Date(`${date}T00:00:00Z`).getUTCDay();
  return addDays(date, -((sundayFirst + DAYS_AFTER_MONDAY_OFFSET) % DAYS_IN_WEEK));
}
