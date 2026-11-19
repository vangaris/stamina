import { DayType } from '../enums/day-type.ts';

/**
 * What a day asks of the body, from its hardest training: a hard Activity, any other Activity,
 * a Session, else rest. `activities` lists whether each Activity of the day is hard.
 */
export function dayTypeFrom(day: {
  activities: readonly { hard: boolean }[];
  hasSession: boolean;
}): DayType {
  if (day.activities.some(({ hard }) => hard)) return DayType.HardActivity;
  if (day.activities.length > 0) return DayType.Activity;
  return day.hasSession ? DayType.Session : DayType.Rest;
}
