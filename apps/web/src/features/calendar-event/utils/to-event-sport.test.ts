import { SportKind } from '@stamina/contracts';
import { EventKind, LaunchSport } from '@stamina/domain';
import { describe, expect, it } from 'vitest';
import { toEventSport } from './to-event-sport.ts';

const KITE = { kind: SportKind.Launch, sport: LaunchSport.Kitesurfing } as const;
const PADEL = { kind: SportKind.Launch, sport: LaunchSport.Padel } as const;

describe('toEventSport', () => {
  it('plays a padel match in Padel, whatever the person’s sport', () => {
    expect(toEventSport(EventKind.Padel, KITE, '')).toEqual(PADEL);
  });

  it('plays a competition or tournament in the person’s own sport, or Padel before it is known', () => {
    expect(toEventSport(EventKind.Competition, KITE, '')).toEqual(KITE);
    expect(toEventSport(EventKind.Tournament, undefined, '')).toEqual(PADEL);
  });

  it('asks for the sport of an "other" Event and trims what was typed', () => {
    expect(toEventSport(EventKind.Other, KITE, '   ')).toBeUndefined();
    expect(toEventSport(EventKind.Other, KITE, ' Squash ')).toEqual({
      kind: SportKind.Other,
      name: 'Squash',
    });
  });
});
