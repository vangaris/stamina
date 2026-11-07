import { daysBetween } from '@stamina/domain';
import { MEAL_IDEAS_DATE_WINDOW_DAYS } from './config.ts';

/**
 * Whether `date` may make AI ideas or store a day when today (UTC) is `today`: at most
 * `MEAL_IDEAS_DATE_WINDOW_DAYS` before or after it. Both are `YYYY-MM-DD`.
 */
export function isMealIdeaDateOpen(today: string, date: string): boolean {
  return Math.abs(daysBetween(today, date)) <= MEAL_IDEAS_DATE_WINDOW_DAYS;
}
