import { describe, expect, it } from 'vitest';
import { EVENT_PREP_LOAD_CAP, EVENT_PREP_MAX_SETS, EVENT_TAPER_DAYS } from '../config.ts';
import { EventPrepBlock } from '../enums/event-prep-block.ts';
import { EventPrepKind } from '../enums/event-prep-kind.ts';
import { LoadGuidance } from '../enums/load-guidance.ts';
import { PrescriptionUnit } from '../enums/prescription-unit.ts';
import { SessionFocus } from '../enums/session-focus.ts';
import { SessionSlot } from '../enums/session-slot.ts';
import { Weekday } from '../enums/weekday.ts';
import type { AdaptationSession, GeneratedExercise } from '../types.ts';
import { addDays } from './add-days.ts';
import { planEventPrep, type EventPrepPlan } from './plan-event-prep.ts';
import { weekdayOf } from './weekday-of.ts';

/** 2026-11-02 is a Monday: weeks of the test Program start on Mondays. */
const ANCHOR = '2026-11-02';
const TODAY = '2026-11-03';
const EVENT = '2026-12-06';

const exercise = (id: string, slot: SessionSlot, sets: number): GeneratedExercise => ({
  exerciseId: id,
  slot,
  sets,
  repMin: 6,
  repMax: 8,
  unit: PrescriptionUnit.Reps,
  rir: 2,
  loadGuidance: LoadGuidance.RpeGuided,
});

/** A Session with four main-strength exercises of 4 sets each: 16 sets, so 10% of a one-Session week rounds to 1. */
const session = (
  id: string,
  date: string,
  overrides: Partial<AdaptationSession> = {},
): AdaptationSession => ({
  id,
  revision: 1,
  date,
  weekday: weekdayOf(date) as Weekday,
  focus: SessionFocus.Lower,
  minutes: 45,
  finished: false,
  started: false,
  exercises: [
    exercise(`${id}-a`, SessionSlot.MainStrength, 4),
    exercise(`${id}-b`, SessionSlot.MainStrength, 4),
    exercise(`${id}-c`, SessionSlot.MainStrength, 4),
    exercise(`${id}-d`, SessionSlot.MainStrength, 4),
  ],
  ...overrides,
});

const base = (
  sessions: AdaptationSession[],
  extra: Partial<Parameters<typeof planEventPrep>[0]> = {},
) =>
  planEventPrep({
    sessions,
    eventDate: EVENT,
    today: TODAY,
    weekAnchor: ANCHOR,
    limited: false,
    ...extra,
  });
const ready = (plan: EventPrepPlan) => {
  if (plan.status !== 'ready') throw new Error('expected a plan');
  return plan.changes;
};

describe('planEventPrep', () => {
  it('eases off the Sessions in the days before the event with one set fewer and one more rep in reserve', () => {
    const close = session('close', addDays(EVENT, -2));
    const changes = ready(base([close]));

    expect(changes).toHaveLength(1);
    expect(changes[0]).toMatchObject({ kind: EventPrepKind.Taper, setsBefore: 16, setsAfter: 12 });
    expect(changes[0]!.revision.exercises.every(({ sets, rir }) => sets === 3 && rir === 3)).toBe(
      true,
    );
    expect(changes[0]!.revision.supersedes).toBe('close');
  });

  it('adds sets to the main lifts in the weeks before the taper, never above the cap', () => {
    // Three Sessions of 16 sets in one week: 48 planned, 10% rounds down to 4 added sets.
    const week = ['2026-11-16', '2026-11-18', '2026-11-20'].map((date, index) =>
      session(`s${index}`, date),
    );
    const changes = ready(base(week));

    const added = changes.reduce(
      (sum, { setsAfter, setsBefore }) => sum + setsAfter - setsBefore,
      0,
    );
    expect(changes.every(({ kind }) => kind === EventPrepKind.Build)).toBe(true);
    expect(added).toBe(Math.floor(48 * EVENT_PREP_LOAD_CAP));
    expect(added).toBeGreaterThan(0);
    for (const { revision } of changes) {
      for (const { sets } of revision.exercises) expect(sets).toBeLessThanOrEqual(5);
    }
  });

  it('adds nothing when the week is too small for the cap to give a whole set', () => {
    // 16 planned sets in the week: 10% is 1.6, which is 1; two Sessions of 4 sets (8) give 0.
    const small = session('small', '2026-11-17', {
      exercises: [
        exercise('a', SessionSlot.MainStrength, 4),
        exercise('b', SessionSlot.MainStrength, 4),
      ],
    });

    expect(ready(base([small]))).toEqual([]);
  });

  it('never adds a set to an exercise already at the maximum, to a non-main slot or to a Recovery Session', () => {
    const full = session('full', '2026-11-17', {
      exercises: [
        exercise('a', SessionSlot.MainStrength, EVENT_PREP_MAX_SETS),
        exercise('b', SessionSlot.AccessoriesCore, 4),
        exercise('c', SessionSlot.MainStrength, EVENT_PREP_MAX_SETS),
        exercise('d', SessionSlot.MainStrength, EVENT_PREP_MAX_SETS),
        exercise('e', SessionSlot.MainStrength, EVENT_PREP_MAX_SETS),
        exercise('f', SessionSlot.MainStrength, EVENT_PREP_MAX_SETS),
      ],
    });
    const recovery = session('rec', '2026-11-19', { focus: SessionFocus.Recovery });

    expect(ready(base([full, recovery]))).toEqual([]);
  });

  it('leaves alone a Session that is started, finished, past, or on or after the event', () => {
    const untouched = [
      session('started', addDays(EVENT, -2), { started: true }),
      session('finished', addDays(EVENT, -2), { finished: true }),
      session('past', '2026-11-02'),
      session('eventday', EVENT),
      session('after', addDays(EVENT, 3)),
    ];

    expect(ready(base(untouched))).toEqual([]);
  });

  it('adds only to the weeks inside the build window, and tapers only inside the taper window', () => {
    const far = session('far', '2026-11-05');
    const near = session('near', addDays(EVENT, -EVENT_TAPER_DAYS));

    const changes = ready(base([far, near]));

    expect(changes.map(({ revision }) => revision.supersedes)).toEqual(['near']);
  });

  it('is blocked in Limited mode and when the event is today or past', () => {
    const sessions = [session('a', addDays(EVENT, -2))];

    expect(base(sessions, { limited: true })).toEqual({
      status: 'blocked',
      reason: EventPrepBlock.Limited,
    });
    for (const eventDate of [TODAY, '2026-11-01']) {
      expect(base(sessions, { eventDate })).toEqual({
        status: 'blocked',
        reason: EventPrepBlock.TooLate,
      });
    }
  });

  it('is deterministic', () => {
    const week = ['2026-11-16', '2026-11-18'].map((date, index) => session(`s${index}`, date));

    expect(base(week)).toEqual(base([...week].reverse()));
  });
});
