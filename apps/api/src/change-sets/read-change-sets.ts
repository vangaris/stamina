import type { ChangeSet } from '@stamina/contracts';
import { desc, eq } from 'drizzle-orm';
import { changeSet, changeSetUndo } from '../db/schema.ts';
import type { UserTx } from '../db/types.ts';
import { toChangeSet } from './to-change-set.ts';

/** The most Change sets one read returns. */
const CHANGE_SETS_PER_READ = 20;

/** The user's latest Change sets, newest first, each with whether it was undone. Row-level security keeps it to their own. */
export async function readChangeSets(tx: UserTx, userId: string): Promise<ChangeSet[]> {
  const rows = await tx
    .select({ row: changeSet, undoId: changeSetUndo.id })
    .from(changeSet)
    .leftJoin(changeSetUndo, eq(changeSetUndo.changeSetId, changeSet.id))
    .where(eq(changeSet.userId, userId))
    .orderBy(desc(changeSet.createdAt), desc(changeSet.id))
    .limit(CHANGE_SETS_PER_READ);
  return rows.map(({ row, undoId }) => toChangeSet(row, undoId !== null));
}
