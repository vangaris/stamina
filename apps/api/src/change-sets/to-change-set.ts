import type { ChangeSet } from '@stamina/contracts';
import { UNDO_WINDOW_HOURS } from '@stamina/domain';
import type { ChangeSetRow } from './types.ts';

const MS_PER_HOUR = 60 * 60 * 1000;

/** A stored Change set as the contract shows it; `undone` comes from the Undo row. */
export function toChangeSet(row: ChangeSetRow, undone: boolean): ChangeSet {
  return {
    id: row.id,
    trigger: row.trigger,
    scope: row.scope,
    createdAt: row.createdAt.toISOString(),
    undoableUntil: new Date(
      row.createdAt.getTime() + UNDO_WINDOW_HOURS * MS_PER_HOUR,
    ).toISOString(),
    undone,
  };
}
