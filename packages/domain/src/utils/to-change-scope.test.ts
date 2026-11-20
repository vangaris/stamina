import { describe, expect, it } from 'vitest';
import { AdaptationChangeKind } from '../enums/adaptation-change-kind.ts';
import { ChangeScope } from '../enums/change-scope.ts';
import { toChangeScope } from './to-change-scope.ts';

describe('toChangeScope', () => {
  it('is the week for a change that remakes the week in a new Block', () => {
    expect(toChangeScope(AdaptationChangeKind.RepeatWeek)).toBe(ChangeScope.Week);
    expect(toChangeScope(AdaptationChangeKind.RestartBlock)).toBe(ChangeScope.Week);
  });

  it('is the day for every change that revises Sessions of the current week', () => {
    const others = Object.values(AdaptationChangeKind).filter(
      (kind) =>
        kind !== AdaptationChangeKind.RepeatWeek && kind !== AdaptationChangeKind.RestartBlock,
    );
    expect(others.length).toBeGreaterThan(0);
    for (const kind of others) expect(toChangeScope(kind)).toBe(ChangeScope.Day);
  });
});
