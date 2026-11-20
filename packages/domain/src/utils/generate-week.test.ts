import { describe, expect, it } from 'vitest';
import { MAX_RIR, MIN_STYLE_POOL, OLYMPIC_LIFT_IDS } from '../config.ts';
import { Emphasis } from '../enums/emphasis.ts';
import { MovementPattern } from '../enums/movement-pattern.ts';
import { SessionSlot } from '../enums/session-slot.ts';
import { TrainingMode } from '../enums/training-mode.ts';
import { TrainingStyle } from '../enums/training-style.ts';
import { PADEL_GENERATION, WEEK_START } from '../testing/adaptation-fixtures.ts';
import { generateWeek } from './generate-week.ts';

const week = (weekInBlock: number, extra: { rirBoost?: number } = {}, limited = false) =>
  generateWeek({
    ...PADEL_GENERATION,
    mode: limited ? TrainingMode.Limited : TrainingMode.Full,
    weekInBlock,
    startsOn: WEEK_START,
    ...extra,
  })!;

describe('generateWeek rirBoost', () => {
  it('is the same week without a boost and with a boost of zero', () => {
    expect(week(1, { rirBoost: 0 })).toEqual(week(1));
  });

  it('adds the boost to every rated exercise and changes nothing else', () => {
    const plain = week(1);
    const boosted = week(1, { rirBoost: 1 });
    expect(boosted.sessions.map(({ date, focus }) => [date, focus])).toEqual(
      plain.sessions.map(({ date, focus }) => [date, focus]),
    );
    boosted.sessions.forEach((session, index) =>
      session.exercises.forEach((exercise, i) => {
        const old = plain.sessions[index]!.exercises[i]!;
        expect({ ...exercise, rir: old.rir }).toEqual(old);
        expect(exercise.rir).toBe(old.rir === null ? null : old.rir + 1);
      }),
    );
  });

  it('never goes past the most reps in reserve, also for a Limited person', () => {
    for (const limited of [false, true]) {
      const rirs = week(4, { rirBoost: 3 }, limited)
        .sessions.flatMap((s) => s.exercises)
        .flatMap(({ rir }) => (rir === null ? [] : [rir]));
      expect(Math.max(...rirs)).toBe(MAX_RIR);
    }
  });
});

describe('generateWeek emphasis', () => {
  it('uses the Block`s Emphasis when given and chooses one otherwise', () => {
    const chosen = week(2);
    const other =
      chosen.emphasis === Emphasis.Strength ? Emphasis.StrengthEndurance : Emphasis.Strength;
    const forced = generateWeek({
      ...PADEL_GENERATION,
      weekInBlock: 2,
      startsOn: WEEK_START,
      emphasis: other,
    })!;
    expect(forced.emphasis).toBe(other);
    expect(chosen.emphasis).not.toBe(other);
  });
});

describe('generateWeek likes', () => {
  const plain = week(1);
  const planned = new Set(plain.sessions.flatMap((s) => s.exercises.map((e) => e.exerciseId)));
  const unplanned = PADEL_GENERATION.library.find((exercise) => !planned.has(exercise.id))!;

  it('is the same week with no likes and with an empty list', () => {
    expect(
      generateWeek({
        ...PADEL_GENERATION,
        weekInBlock: 1,
        startsOn: WEEK_START,
        likedExerciseIds: [],
      }),
    ).toEqual(plain);
  });

  it('prefers a liked exercise among otherwise equal candidates', () => {
    const liked = generateWeek({
      ...PADEL_GENERATION,
      weekInBlock: 1,
      startsOn: WEEK_START,
      likedExerciseIds: [unplanned.id],
    })!;
    const ids = liked.sessions.flatMap((s) => s.exercises.map((e) => e.exerciseId));
    expect(ids).toContain(unplanned.id);
  });

  it('never plans a liked exercise the library does not hold', () => {
    const liked = generateWeek({
      ...PADEL_GENERATION,
      library: PADEL_GENERATION.library.filter((exercise) => exercise.id !== unplanned.id),
      weekInBlock: 1,
      startsOn: WEEK_START,
      likedExerciseIds: [unplanned.id],
    })!;
    const ids = liked.sessions.flatMap((s) => s.exercises.map((e) => e.exerciseId));
    expect(ids).not.toContain(unplanned.id);
  });
});

describe('generateWeek training style', () => {
  const mainStrength = PADEL_GENERATION.library.filter((e) =>
    e.slots.includes(SessionSlot.MainStrength),
  );
  const tagged = (ids: ReadonlySet<string>) =>
    PADEL_GENERATION.library.map((e) =>
      ids.has(e.id) ? { ...e, styles: [TrainingStyle.Calisthenics] } : e,
    );
  const plan = (library: typeof PADEL_GENERATION.library, style?: TrainingStyle) =>
    generateWeek({
      ...PADEL_GENERATION,
      library,
      weekInBlock: 1,
      startsOn: WEEK_START,
      ...(style ? { trainingStyle: style } : {}),
    })!;
  const mainIds = (generated: ReturnType<typeof plan>) =>
    generated.sessions.flatMap((s) =>
      s.exercises.filter((e) => e.slot === SessionSlot.MainStrength).map((e) => e.exerciseId),
    );

  it('plans main-strength exercises of the style when enough exist', () => {
    const styled = new Set(mainStrength.map((e) => e.id));
    const generated = plan(tagged(styled), TrainingStyle.Calisthenics);
    expect(generated.styleFallback).toBe(false);
    expect(mainIds(generated).every((id) => styled.has(id))).toBe(true);
  });

  it('falls back to the unstyled pool, and says so, when the styled pool is thin', () => {
    const thin = new Set(mainStrength.slice(0, MIN_STYLE_POOL - 1).map((e) => e.id));
    const generated = plan(tagged(thin), TrainingStyle.Calisthenics);
    expect(generated.styleFallback).toBe(true);
    expect(generated.sessions).toHaveLength(plain().sessions.length);
  });

  it('changes nothing without a style', () => {
    const generated = plan(PADEL_GENERATION.library);
    expect(generated).toEqual(plain());
    expect(generated.styleFallback).toBe(false);
  });

  function plain() {
    return week(1);
  }
});

describe('generateWeek Olympic lifts', () => {
  const lift = {
    id: OLYMPIC_LIFT_IDS[0]!,
    movementPattern: MovementPattern.Hinge,
    rirSuitable: false,
    equipment: [],
    locations: PADEL_GENERATION.library[0]!.locations,
    slots: [SessionSlot.MainStrength],
    highLoadAreas: [],
    styles: [TrainingStyle.Weightlifting],
  };
  const library = [
    ...PADEL_GENERATION.library.filter(
      (e) =>
        !e.slots.includes(SessionSlot.MainStrength) || e.movementPattern !== MovementPattern.Hinge,
    ),
    lift,
  ];
  const ids = (limited: boolean) =>
    generateWeek({
      ...PADEL_GENERATION,
      library,
      mode: limited ? TrainingMode.Limited : TrainingMode.Full,
      weekInBlock: 1,
      startsOn: WEEK_START,
      trainingStyle: TrainingStyle.Weightlifting,
    })!.sessions.flatMap((s) => s.exercises.map((e) => e.exerciseId));

  it('plans a lift in a lower Session of a weightlifting Program', () => {
    expect(ids(false)).toContain(lift.id);
  });

  it('never plans one in Limited mode', () => {
    expect(ids(true)).not.toContain(lift.id);
  });
});
