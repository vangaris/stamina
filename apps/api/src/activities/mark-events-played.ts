import { ActivityCancelReason, ActivitySource } from '@stamina/domain';
import { and, eq } from 'drizzle-orm';
import { activity, activityCancel } from '../db/schema.ts';
import type { UserTx } from '../db/types.ts';
import { isNotCancelled } from './is-not-cancelled.ts';

/**
 * Takes the user's planned Events of `date` off the calendar with a cancel row of reason `played`:
 * the Activity they just logged for that day is the one that counts (it carries the Load and the
 * rules read it), so the Event must not count twice. Nothing happens when there is no Event that
 * day. The caller holds `lockUser`.
 */
export async function markEventsPlayed(tx: UserTx, userId: string, date: string): Promise<void> {
  const events = await tx
    .select({ id: activity.id })
    .from(activity)
    .where(
      and(
        eq(activity.userId, userId),
        eq(activity.date, date),
        eq(activity.source, ActivitySource.Event),
        isNotCancelled(tx),
      ),
    );
  if (events.length === 0) return;
  await tx
    .insert(activityCancel)
    .values(
      events.map(({ id }) => ({ activityId: id, userId, reason: ActivityCancelReason.Played })),
    )
    .onConflictDoNothing();
}
