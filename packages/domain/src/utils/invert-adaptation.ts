import type { TakenRevision, UndoStep, UndoableSession } from '../types.ts';

/**
 * How to undo an accepted Adaptation: for each Session it made, a new revision that replaces it
 * and restores the Session it had replaced. The restored copy goes in the earlier Session's own
 * Block and on its own day (a repeated week or restarted Block made its Sessions in a new Block),
 * with a revision above both the Session being replaced and every revision already stored for
 * that Block and day, so the unique key on Block, day and revision holds. Nothing is deleted:
 * undoing is one more revision. Steps come in the order of `changed`.
 */
export function invertAdaptation(
  changed: readonly UndoableSession[],
  taken: readonly TakenRevision[],
): UndoStep[] {
  const used = [...taken];
  return changed.map(({ sessionId, revision, previous }) => {
    const highest = Math.max(
      revision,
      ...used
        .filter(({ blockId, date }) => blockId === previous.blockId && date === previous.date)
        .map((row) => row.revision),
    );
    used.push({ blockId: previous.blockId, date: previous.date, revision: highest + 1 });
    return {
      replaces: sessionId,
      restores: previous.sessionId,
      blockId: previous.blockId,
      revision: highest + 1,
    };
  });
}
