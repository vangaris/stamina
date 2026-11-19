import type { ProgramWeek } from '@stamina/contracts';
import { DAYS_IN_WEEK, addDays } from '@stamina/domain';
import { eq, inArray } from 'drizzle-orm';
import { exercise, profile, sessionExercise, sessionLog } from '../db/schema.ts';
import type { UserTx } from '../db/types.ts';
import { toSavedProfile } from '../profile/to-saved-profile.ts';
import { readStoredWeeks, type StoredWeekRef } from './read-stored-weeks.ts';
import { toProgramWeek } from './to-program-week.ts';

/** The stored weeks as the contract's weeks, in the order given, with their exercises, finish records and the play pattern read once. */
export async function toProgramWeeks(
  tx: UserTx,
  userId: string,
  weeks: readonly StoredWeekRef[],
): Promise<ProgramWeek[]> {
  if (weeks.length === 0) return [];
  const sessionIds = weeks.flatMap((week) => week.sessions.map((row) => row.id));
  const exercises = await tx
    .select({ row: sessionExercise, nameEn: exercise.nameEn, nameEl: exercise.nameEl })
    .from(sessionExercise)
    .innerJoin(exercise, eq(exercise.id, sessionExercise.exerciseId))
    .where(inArray(sessionExercise.sessionId, sessionIds));
  const finished = await tx
    .select({ sessionId: sessionLog.sessionId })
    .from(sessionLog)
    .where(inArray(sessionLog.sessionId, sessionIds));
  const [profileRow] = await tx.select().from(profile).where(eq(profile.userId, userId));
  const finishedSessionIds = new Set(finished.map(({ sessionId }) => sessionId));

  return weeks.map((week) => {
    const ids = new Set(week.sessions.map((row) => row.id));
    return toProgramWeek({
      block: week.block,
      sessions: week.sessions,
      exercises: exercises
        .filter(({ row }) => ids.has(row.sessionId))
        .map(({ row, nameEn, nameEl }) => ({ row, name: { en: nameEn, el: nameEl } })),
      finishedSessionIds,
      play: profileRow === undefined ? null : toSavedProfile(profileRow),
    });
  });
}

/**
 * The stored weeks of the user's Program that have a day between `from` and `to` (both
 * `YYYY-MM-DD`, inclusive), oldest first, each as `readProgram` shows a week. Empty before the
 * Program exists or when no week is stored in the range. Reads as the app role (row-level security).
 */
export async function readProgramWeeks(
  tx: UserTx,
  userId: string,
  from: string,
  to: string,
): Promise<ProgramWeek[]> {
  const weeks = (await readStoredWeeks(tx, userId)).filter(
    (week) => week.startsOn <= to && addDays(week.startsOn, DAYS_IN_WEEK - 1) >= from,
  );
  return toProgramWeeks(tx, userId, weeks);
}
