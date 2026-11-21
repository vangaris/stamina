import { describe, expect, it } from 'vitest';
import { AdaptationChangeKind } from '../enums/adaptation-change-kind.ts';
import { ChangeScope } from '../enums/change-scope.ts';
import { SessionFocus } from '../enums/session-focus.ts';
import { Weekday } from '../enums/weekday.ts';
import {
  activityFact,
  adaptationContext,
  layout,
  PADEL_GENERATION,
} from '../testing/adaptation-fixtures.ts';
import type { AdaptationContext, GenerationBasis } from '../types.ts';
import { changeOptions } from './change-options.ts';

/** Padel with only Tuesday hard and every day available, so a move has somewhere to go. */
const TUE_HARD: GenerationBasis = {
  ...PADEL_GENERATION,
  playDays: [Weekday.Tue],
  trainingWeek: { ...PADEL_GENERATION.trainingWeek, availableDays: Object.values(Weekday) },
};
const wed = (overrides: Partial<AdaptationContext> = {}): AdaptationContext =>
  adaptationContext({
    today: '2026-11-04',
    generation: TUE_HARD,
    activities: [activityFact('a1', '2026-11-04')],
    sessions: layout([SessionFocus.Upper, '2026-11-05']),
    ...overrides,
  });
const trigger = { triggerKey: 'a1', basis: [{ sessionId: 's1', revision: 1 }] };

describe('changeOptions', () => {
  it('offers the Recovery swap and the dropped set on the same day, and the move to another day', () => {
    const options = changeOptions(wed(), trigger);

    expect(options.map(({ id }) => id)).toEqual(['recovery', 'drop-set', 'move:2026-11-06']);
    expect(options.map(({ scope }) => scope)).toEqual([
      ChangeScope.Day,
      ChangeScope.Day,
      ChangeScope.Week,
    ]);
    expect(options[2]!.change).toEqual({
      kind: AdaptationChangeKind.MoveSession,
      sessionId: 's1',
      from: '2026-11-05',
      to: '2026-11-06',
    });
  });

  it('offers nothing when the Activity or the Session is gone', () => {
    expect(changeOptions(wed({ activities: [] }), trigger)).toEqual([]);
    expect(
      changeOptions(wed(), { triggerKey: 'a1', basis: [{ sessionId: 'nope', revision: 1 }] }),
    ).toEqual([]);
  });

  it('never offers a Session that has been started', () => {
    const [session] = layout([SessionFocus.Upper, '2026-11-05']);

    expect(changeOptions(wed({ sessions: [{ ...session!, started: true }] }), trigger)).toEqual([]);
  });

  it('never offers a move onto a day that is too close to the Activity or taken', () => {
    const options = changeOptions(
      wed({
        sessions: layout([SessionFocus.Upper, '2026-11-05'], [SessionFocus.Lower, '2026-11-06']),
      }),
      trigger,
    );

    expect(options.some(({ id }) => id.startsWith('move:'))).toBe(false);
  });
});
