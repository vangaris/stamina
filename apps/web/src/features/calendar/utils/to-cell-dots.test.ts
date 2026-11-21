import { Intensity } from '@stamina/domain';
import { describe, expect, it } from 'vitest';
import { CalendarDot } from '../enums/calendar-dot';
import { hardActivityCell, makeCell, sessionCell } from '../testing/create-mock-mediator';
import { toCellDots } from './to-cell-dots';

describe('toCellDots', () => {
  it('has no marks for a rest day', () => {
    expect(toCellDots(makeCell('2026-11-12'))).toEqual([]);
  });

  it('marks a Session, an Activity and a low Check-in, in that order', () => {
    const cell = {
      ...sessionCell('2026-11-12'),
      activities: [{ id: 'a', planned: true, intensity: Intensity.Easy, eventKind: null }],
      poorCheckin: true,
    };
    expect(toCellDots(cell)).toEqual([
      CalendarDot.Session,
      CalendarDot.Activity,
      CalendarDot.LowCheckin,
    ]);
  });

  it('marks one hard Activity mark however many Activities the day holds', () => {
    const cell = {
      ...hardActivityCell('2026-11-12'),
      activities: [
        { id: 'a', planned: true, intensity: Intensity.Easy, eventKind: null },
        { id: 'b', planned: false, intensity: Intensity.Hard, eventKind: null },
      ],
    };
    expect(toCellDots(cell)).toEqual([CalendarDot.HardActivity]);
  });
});
