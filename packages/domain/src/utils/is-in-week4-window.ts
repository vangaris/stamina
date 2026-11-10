import { WEEK4_PROMPT_FIRST_DAY, WEEK4_PROMPT_LAST_DAY } from '../config.ts';
import { daysBetween } from './days-between.ts';

const utcDay = (moment: Date) => moment.toISOString().slice(0, 10);

/**
 * Whether `now` falls in the person's week 4: days `WEEK4_PROMPT_FIRST_DAY` to
 * `WEEK4_PROMPT_LAST_DAY`, where day 1 is the UTC calendar day their profile was created.
 */
export function isInWeek4Window(profileCreatedAt: Date, now: Date): boolean {
  const day = daysBetween(utcDay(profileCreatedAt), utcDay(now)) + 1;
  return day >= WEEK4_PROMPT_FIRST_DAY && day <= WEEK4_PROMPT_LAST_DAY;
}
