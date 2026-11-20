import type { ExportedChangeSet } from '@stamina/contracts';
import { asc, eq } from 'drizzle-orm';
import { changeSet, changeSetItem, changeSetUndo } from '../db/schema.ts';
import type { UserTx } from '../db/types.ts';

/** Every Change set of the user for the data export, oldest first, with the Sessions it made and when it was undone. */
export async function readExportedChangeSets(
  tx: UserTx,
  userId: string,
): Promise<ExportedChangeSet[]> {
  const sets = await tx
    .select({ row: changeSet, undoneAt: changeSetUndo.createdAt })
    .from(changeSet)
    .leftJoin(changeSetUndo, eq(changeSetUndo.changeSetId, changeSet.id))
    .where(eq(changeSet.userId, userId))
    .orderBy(asc(changeSet.createdAt), asc(changeSet.id));
  const items = await tx
    .select()
    .from(changeSetItem)
    .where(eq(changeSetItem.userId, userId))
    .orderBy(asc(changeSetItem.sequence));
  return sets.map(({ row, undoneAt }) => ({
    id: row.id,
    trigger: row.trigger,
    scope: row.scope,
    ruleIds: row.ruleIds,
    rulesVersion: row.rulesVersion,
    inputsHash: row.inputsHash,
    createdAt: row.createdAt.toISOString(),
    sessionIds: items.filter(({ changeSetId }) => changeSetId === row.id).map(({ refId }) => refId),
    undoneAt: undoneAt === null ? null : undoneAt.toISOString(),
  }));
}
