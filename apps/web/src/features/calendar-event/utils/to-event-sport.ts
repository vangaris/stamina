import { SportKind, type SavedProfile } from '@stamina/contracts';
import { EventKind, LaunchSport } from '@stamina/domain';

type EventSport = SavedProfile['sport'];

/**
 * The sport an Event is played in. A padel match is Padel; "other" is the sport the person typed
 * (none yet: `undefined`); a competition or tournament is in the person's own sport, or Padel until
 * their profile is read.
 */
export function toEventSport(
  kind: EventKind,
  profileSport: EventSport | undefined,
  otherName: string,
): EventSport | undefined {
  if (kind === EventKind.Padel) return { kind: SportKind.Launch, sport: LaunchSport.Padel };
  if (kind === EventKind.Other) {
    const name = otherName.trim();
    return name === '' ? undefined : { kind: SportKind.Other, name };
  }
  return profileSport ?? { kind: SportKind.Launch, sport: LaunchSport.Padel };
}
