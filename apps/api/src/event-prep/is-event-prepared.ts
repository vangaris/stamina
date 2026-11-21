import { AdaptationRule } from '@stamina/domain';
import { and, eq, isNull } from 'drizzle-orm';
import { changeSet, changeSetUndo } from '../db/schema.ts';
import type { UserTx } from '../db/types.ts';
import { eventPrepHash } from './event-prep-hash.ts';

/** Whether a Change set for this event's prep exists that was not undone, so prep is not made twice. */
export async function isEventPrepared(
  tx: UserTx,
  userId: string,
  activityId: string,
): Promise<boolean> {
  const [found] = await tx
    .select({ id: changeSet.id })
    .from(changeSet)
    .leftJoin(changeSetUndo, eq(changeSetUndo.changeSetId, changeSet.id))
    .where(
      and(
        eq(changeSet.userId, userId),
        eq(changeSet.trigger, AdaptationRule.EventPrep),
        eq(changeSet.inputsHash, await eventPrepHash(activityId)),
        isNull(changeSetUndo.id),
      ),
    );
  return found !== undefined;
}
