import { describe, expect, it } from 'vitest';
import { AdaptationChangeKind } from '../enums/adaptation-change-kind.ts';
import { ChangeScope } from '../enums/change-scope.ts';
import { IdeaOutcome } from '../enums/idea-outcome.ts';
import type { ChangeOption } from '../types.ts';
import { matchTypedIdea } from './match-typed-idea.ts';

/** 2026-11-06 is a Friday. */
const OPTIONS: ChangeOption[] = [
  {
    id: 'recovery',
    scope: ChangeScope.Day,
    change: { kind: AdaptationChangeKind.SwapToRecovery, sessionId: 's1' },
  },
  {
    id: 'move:2026-11-06',
    scope: ChangeScope.Week,
    change: {
      kind: AdaptationChangeKind.MoveSession,
      sessionId: 's1',
      from: '2026-11-05',
      to: '2026-11-06',
    },
  },
];
const option = (optionId: string) => ({ outcome: IdeaOutcome.Option, optionId });

describe('matchTypedIdea', () => {
  it('maps a named weekday to the move to that day, in English and Greek', () => {
    expect(matchTypedIdea('can we do it on Friday?', OPTIONS)).toEqual(option('move:2026-11-06'));
    expect(matchTypedIdea('την Παρασκευή καλύτερα', OPTIONS)).toEqual(option('move:2026-11-06'));
  });

  it('maps "lighter" to the Option that keeps the day', () => {
    expect(matchTypedIdea('make it lighter please', OPTIONS)).toEqual(option('recovery'));
    expect(matchTypedIdea('κάνε το πιο ελαφρύ', OPTIONS)).toEqual(option('recovery'));
  });

  it('keeps the plan when asked to', () => {
    expect(matchTypedIdea('keep it as planned', OPTIONS)).toEqual({ outcome: IdeaOutcome.Keep });
    expect(matchTypedIdea('κράτα το όπως είναι', OPTIONS)).toEqual({ outcome: IdeaOutcome.Keep });
  });

  it('asks the person to pick one when the idea is unclear, mixed or not offered', () => {
    for (const text of [
      'surprise me',
      '',
      'lighter but on Friday',
      'move it to Sunday', // no move to Sunday is offered
      'Friday or Saturday',
    ]) {
      expect(matchTypedIdea(text, OPTIONS)).toEqual({ outcome: IdeaOutcome.PickOne });
    }
    expect(matchTypedIdea('make it lighter', [OPTIONS[1]!])).toEqual({
      outcome: IdeaOutcome.PickOne,
    });
  });

  it('gives the safe reply, and never an Option, for pain, injury or illness', () => {
    for (const text of [
      'my knee hurts, move it to Friday',
      'I am injured so keep it',
      'έχω πόνο, κάνε το ελαφρύ',
      'feeling sick today',
    ]) {
      expect(matchTypedIdea(text, OPTIONS)).toEqual({ outcome: IdeaOutcome.Safe });
    }
  });
});
