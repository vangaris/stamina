import { canonicalJson } from '../program/canonical-json.ts';
import type { ProfileRow } from './types.ts';

/**
 * Whether a profile save changed anything the engine plans from: the goal, the play pattern, the
 * sport and the training week (days, minutes and Sessions per week). Locale, nutrition and the
 * rest of the profile never reach a Program, so a save that only changes them leaves the stored
 * weeks alone.
 */
export function engineInputsChanged(before: ProfileRow, after: ProfileRow): boolean {
  const pick = (row: ProfileRow) =>
    canonicalJson({
      goal: row.goal,
      playDays: row.playDays,
      playVaries: row.playVaries,
      playIntensity: row.playIntensity,
      sportKind: row.sportKind,
      launchSport: row.launchSport,
      otherSportName: row.otherSportName,
      trainingWeek: [row.sessionsPerWeek, row.sessionMinutes, row.availableDays],
    });
  return pick(before) !== pick(after);
}
