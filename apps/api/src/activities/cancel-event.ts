import type { CancelEventResult } from '@stamina/contracts';
import { ActivityCancelReason, ActivitySource } from '@stamina/domain';
import { and, eq } from 'drizzle-orm';
import { lockUser } from '../db/lock-user.ts';
import { activity, activityCancel } from '../db/schema.ts';
import type { Db } from '../db/types.ts';
import { withUser } from '../db/with-user.ts';

/**
 * Takes one of the user's Events off the calendar by adding a cancel row (nothing is edited or
 * deleted). `null` when the id is not one of their Events (a played Activity is never cancelled).
 * Cancelling again is a replay: `recorded` is false and nothing changes. A suggestion raised on the
 * Event stops standing (`isAdaptationSupported`), so it is no longer listed or accepted. Runs under
 * `lockUser`.
 */
export async function cancelEvent(
  db: Db,
  userId: string,
  activityId: string,
): Promise<CancelEventResult | null> {
  return withUser(db, userId, async (tx) => {
    await lockUser(tx, userId);
    const [event] = await tx
      .select({ id: activity.id })
      .from(activity)
      .where(
        and(
          eq(activity.id, activityId),
          eq(activity.userId, userId),
          eq(activity.source, ActivitySource.Event),
        ),
      );
    if (event === undefined) return null;
    const inserted = await tx
      .insert(activityCancel)
      .values({ activityId, userId, reason: ActivityCancelReason.Cancelled })
      .onConflictDoNothing()
      .returning({ activityId: activityCancel.activityId });
    return { recorded: inserted.length > 0 };
  });
}
