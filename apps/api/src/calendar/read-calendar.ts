import type { Calendar } from '@stamina/contracts';
import { SessionStatus, buildCalendarCells, type CheckinFact } from '@stamina/domain';
import { and, asc, desc, eq, gte, inArray, lte } from 'drizzle-orm';
import { isNotCancelled } from '../activities/index.ts';
import { activity, checkin, sessionLog } from '../db/schema.ts';
import type { UserTx } from '../db/types.ts';
import { readStoredWeeks } from '../program/index.ts';

/**
 * One cell for every day from `from` to `to` (`YYYY-MM-DD`, both included): the day's current
 * Session (read as completed when it has a finish record), its Activities logged or planned, the
 * day type and whether the day's latest Check-in was poor. Three reads for the whole range, never
 * one per day. Activities that were only planned from play days are not stored, so they are not in
 * the cells. Reads as the app role, so row-level security keeps it to the user's own rows.
 */
export async function readCalendar(
  tx: UserTx,
  userId: string,
  from: string,
  to: string,
): Promise<Calendar> {
  const storedSessions = (await readStoredWeeks(tx, userId))
    .flatMap((week) => week.sessions)
    .filter(({ date }) => date >= from && date <= to);
  const finished =
    storedSessions.length === 0
      ? []
      : await tx
          .select({ sessionId: sessionLog.sessionId })
          .from(sessionLog)
          .where(
            inArray(
              sessionLog.sessionId,
              storedSessions.map(({ id }) => id),
            ),
          );
  const finishedIds = new Set(finished.map(({ sessionId }) => sessionId));

  const activities = await tx
    .select({
      id: activity.id,
      date: activity.date,
      planned: activity.planned,
      intensity: activity.intensity,
      eventKind: activity.eventKind,
    })
    .from(activity)
    .where(
      and(
        eq(activity.userId, userId),
        gte(activity.date, from),
        lte(activity.date, to),
        isNotCancelled(tx),
      ),
    )
    .orderBy(asc(activity.loggedAt));

  const checkinRows = await tx
    .select()
    .from(checkin)
    .where(and(eq(checkin.userId, userId), gte(checkin.date, from), lte(checkin.date, to)))
    .orderBy(desc(checkin.submittedAt));
  const latest = new Map<string, CheckinFact>();
  for (const { id, date, sleep, soreness, energy } of checkinRows) {
    if (!latest.has(date)) latest.set(date, { id, date, sleep, soreness, energy });
  }

  return {
    cells: buildCalendarCells({
      from,
      to,
      sessions: storedSessions.map(({ id, date, focus, minutes, status }) => ({
        id,
        date,
        focus,
        minutes,
        status: finishedIds.has(id) ? SessionStatus.Completed : status,
      })),
      activities,
      checkins: [...latest.values()],
    }),
  };
}
