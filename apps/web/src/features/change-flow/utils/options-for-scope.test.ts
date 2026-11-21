import type { ChangeOptionView } from '@stamina/contracts';
import { AdaptationChangeKind, ChangeScope } from '@stamina/domain';
import { describe, expect, it } from 'vitest';
import { optionsForScope } from './options-for-scope.ts';
import { scopesOffered } from './scopes-offered.ts';

const SESSION = '3f0c2a52-4b6e-4f0a-9d8e-0a6f4c1d2b11';
const recovery: ChangeOptionView = {
  id: 'recovery',
  scope: ChangeScope.Day,
  change: { kind: AdaptationChangeKind.SwapToRecovery, sessionId: SESSION },
};
const move: ChangeOptionView = {
  id: 'move:2026-11-06',
  scope: ChangeScope.Week,
  change: {
    kind: AdaptationChangeKind.MoveSession,
    sessionId: SESSION,
    from: '2026-11-05',
    to: '2026-11-06',
  },
};

describe('optionsForScope', () => {
  it('keeps only the same-day Options for "Today only", and all of them for "This week"', () => {
    expect(optionsForScope([recovery, move], ChangeScope.Day)).toEqual([recovery]);
    expect(optionsForScope([recovery, move], ChangeScope.Week)).toEqual([recovery, move]);
  });
});

describe('scopesOffered', () => {
  it('asks about "This week" only when it adds an Option', () => {
    expect(scopesOffered([recovery, move])).toEqual([ChangeScope.Day, ChangeScope.Week]);
    expect(scopesOffered([recovery])).toEqual([ChangeScope.Day]);
    expect(scopesOffered([move])).toEqual([ChangeScope.Week]);
    expect(scopesOffered([])).toEqual([]);
  });
});
