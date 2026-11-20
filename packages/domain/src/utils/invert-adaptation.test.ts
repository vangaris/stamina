import { describe, expect, it } from 'vitest';
import type { UndoableSession } from '../types.ts';
import { invertAdaptation } from './invert-adaptation.ts';

const change = (
  sessionId: string,
  revision: number,
  previous: { sessionId: string; blockId: string; date: string },
): UndoableSession => ({ sessionId, revision, previous });

describe('invertAdaptation', () => {
  it('replaces each Session with a copy of the one it had replaced, one revision up', () => {
    const steps = invertAdaptation(
      [change('s2', 2, { sessionId: 's1', blockId: 'b1', date: '2026-11-10' })],
      [
        { blockId: 'b1', date: '2026-11-10', revision: 1 },
        { blockId: 'b1', date: '2026-11-11', revision: 2 },
      ],
    );
    expect(steps).toEqual([{ replaces: 's2', restores: 's1', blockId: 'b1', revision: 3 }]);
  });

  it('puts the copy in the earlier Session`s Block, above every revision already stored there', () => {
    const [step] = invertAdaptation(
      [change('s2', 2, { sessionId: 's1', blockId: 'b1', date: '2026-11-10' })],
      [
        { blockId: 'b1', date: '2026-11-10', revision: 1 },
        { blockId: 'b1', date: '2026-11-10', revision: 5 },
        { blockId: 'b2', date: '2026-11-10', revision: 9 },
      ],
    );
    expect(step).toMatchObject({ blockId: 'b1', revision: 6 });
  });

  it('keeps a revision above the Session it replaces when the Block holds fewer', () => {
    const [step] = invertAdaptation(
      [change('s2', 4, { sessionId: 's1', blockId: 'b1', date: '2026-11-10' })],
      [{ blockId: 'b1', date: '2026-11-10', revision: 1 }],
    );
    expect(step!.revision).toBe(5);
  });

  it('gives two Sessions on the same Block and day different revisions', () => {
    const steps = invertAdaptation(
      [
        change('s2', 2, { sessionId: 's1', blockId: 'b1', date: '2026-11-10' }),
        change('s4', 2, { sessionId: 's3', blockId: 'b1', date: '2026-11-10' }),
      ],
      [{ blockId: 'b1', date: '2026-11-10', revision: 1 }],
    );
    expect(steps.map(({ revision }) => revision)).toEqual([3, 4]);
  });

  it('makes nothing for nothing', () => {
    expect(invertAdaptation([], [])).toEqual([]);
  });
});
