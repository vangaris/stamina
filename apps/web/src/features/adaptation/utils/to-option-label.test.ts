import { AdaptationChangeKind } from '@stamina/domain';
import { describe, expect, it } from 'vitest';
import { toOptionLabel } from './to-option-label.ts';

const SESSION = '00000000-0000-4000-8000-000000000001';
const t = (key: string, params: Record<string, string | number> = {}) =>
  `${key}${Object.keys(params).length ? ` ${JSON.stringify(params)}` : ''}`;

describe('toOptionLabel', () => {
  it('names the weekdays of a move in the person’s language', () => {
    expect(
      toOptionLabel(
        {
          kind: AdaptationChangeKind.MoveSession,
          sessionId: SESSION,
          from: '2026-11-05',
          to: '2026-11-06',
        },
        t,
      ),
    ).toBe(
      'adaptation.change.move-session {"from":"onboarding.weekdays.thu","to":"onboarding.weekdays.fri"}',
    );
  });

  it('uses the plain sentence of a change that has no day', () => {
    expect(toOptionLabel({ kind: AdaptationChangeKind.DropSet, sessionId: SESSION }, t)).toBe(
      'adaptation.change.drop-set',
    );
  });
});
