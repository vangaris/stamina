import { eq, notExists, type SQL } from 'drizzle-orm';
import { activity, activityCancel } from '../db/schema.ts';
import type { UserTx } from '../db/types.ts';

/**
 * A condition on `activity`: the Activity has no cancel row, so an Event the person cancelled (or
 * played) is skipped by Load, the Adaptation rules, meals and the Calendar. A played Activity
 * never has one.
 */
export function isNotCancelled(tx: UserTx): SQL {
  return notExists(
    tx
      .select({ one: activityCancel.activityId })
      .from(activityCancel)
      .where(eq(activityCancel.activityId, activity.id)),
  );
}
