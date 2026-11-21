import { LaunchSport } from '../enums/launch-sport.ts';
import { EventKind } from '../enums/event-kind.ts';
import { Intensity } from '../enums/intensity.ts';

/**
 * What an Event kind sets for the person: every Event is a hard Activity (a match, a competition
 * and a tournament are all played at full effort); a padel match is the Padel sport, and the other
 * kinds take the person's own sport (`sport: null`: the caller fills it in, and for `Other` asks).
 */
export function eventDefaults(kind: EventKind): {
  intensity: Intensity;
  sport: LaunchSport | null;
} {
  return { intensity: Intensity.Hard, sport: kind === EventKind.Padel ? LaunchSport.Padel : null };
}
