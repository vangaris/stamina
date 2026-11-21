import { and, asc, eq } from 'drizzle-orm';
import { ActivitySource } from '@stamina/domain';
import { activity, session, sessionLog } from '../db/schema.ts';
import type { UserTx } from '../db/types.ts';
import { isNotCancelled } from './is-not-cancelled.ts';
import type { ActivityRow } from './types.ts';

/**
 * Everything that counts towards the user's weekly Load: the finished Sessions (the day each was
 * planned for and its Load) and every logged Activity, oldest first. Events the person planned
 * and has not cancelled or played come back apart (`eventRows`): they carry no Load until played,
 * but the rules know the day is taken by a hard Activity.
 */
export async function readLoadEntries(
  tx: UserTx,
  userId: string,
): Promise<{
  sessionEntries: { date: string; load: number }[];
  activityRows: ActivityRow[];
  eventRows: ActivityRow[];
}> {
  const sessionEntries = await tx
    .select({ date: session.date, load: sessionLog.load })
    .from(sessionLog)
    .innerJoin(session, eq(session.id, sessionLog.sessionId))
    .where(eq(sessionLog.userId, userId));
  const rows = await tx
    .select()
    .from(activity)
    .where(and(eq(activity.userId, userId), isNotCancelled(tx)))
    .orderBy(asc(activity.date), asc(activity.loggedAt), asc(activity.id));
  return {
    sessionEntries,
    activityRows: rows.filter(({ source }) => source !== ActivitySource.Event),
    eventRows: rows.filter(({ source }) => source === ActivitySource.Event),
  };
}
