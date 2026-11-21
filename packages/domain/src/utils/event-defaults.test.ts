import { describe, expect, it } from 'vitest';
import { EventKind } from '../enums/event-kind.ts';
import { Intensity } from '../enums/intensity.ts';
import { LaunchSport } from '../enums/launch-sport.ts';
import { eventDefaults } from './event-defaults.ts';

describe('eventDefaults', () => {
  it('makes a padel match a hard Padel Activity', () => {
    expect(eventDefaults(EventKind.Padel)).toEqual({
      intensity: Intensity.Hard,
      sport: LaunchSport.Padel,
    });
  });

  it('makes every other kind hard and leaves the sport to the person', () => {
    for (const kind of [EventKind.Competition, EventKind.Tournament, EventKind.Other]) {
      expect(eventDefaults(kind)).toEqual({ intensity: Intensity.Hard, sport: null });
    }
  });
});
