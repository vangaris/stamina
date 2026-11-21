import { userExportSchema, type UserExport } from '@stamina/contracts';
import { asc, eq } from 'drizzle-orm';
import type { FieldCipher } from '../crypto/index.ts';
import {
  activity,
  activityCancel,
  checkin,
  consent,
  feedback,
  mealIdeaDay,
  mealLog,
  profile,
  reminder,
  screening,
  sessionLog,
  setLog,
  sport,
  sportRequest,
  stopFlag,
  waterLog,
  weighIn,
} from '../db/schema.ts';
import type { Db } from '../db/types.ts';
import { withUser } from '../db/with-user.ts';
import { toLoggedActivity } from '../activities/index.ts';
import { readAdaptationRows, toExportedAdaptation } from '../adaptations/index.ts';
import { readExportedChangeSets } from '../change-sets/index.ts';
import { toCheckin } from '../checkins/index.ts';
import { toExportedFeedback } from '../feedback/index.ts';
import { readIssuedInvites } from '../invites/read-issued-invites.ts';
import { readProgram, readProgramHistory } from '../program/index.ts';
import { readExerciseDislikeIds } from '../exercise-dislikes/index.ts';
import { readExerciseLikeIds } from '../exercise-likes/index.ts';
import { toExportedReminder } from '../reminders/index.ts';
import { toFinishedSession } from '../sessions/index.ts';
import { toNutritionSetup } from '../nutrition/index.ts';
import { toSavedProfile } from '../profile/to-saved-profile.ts';
import { storedAnswersSchema } from './stored-answers-schema.ts';
import { toSavedScreening } from './to-saved-screening.ts';

/**
 * Everything held about the user: profile, every consent row, the Program week (and every Program, Block, Session revision and exercise ever stored), every logged set, finished Session, Activity, Check-in, Adaptation (with its decision), stop flag, weigh-in, water log, meal log and the stored meal ideas of each day, the Unlock Meals setup, the reminder settings (never the push keys), the exercises disliked, every note and week-4 answer sent, every invite code issued (used or not, never by whom), every sport they asked for and every Screening with its
 * answers decrypted, oldest first. The one place answers leave the server.
 */
export async function exportUserData(
  db: Db,
  cipher: FieldCipher,
  userId: string,
  now: Date,
): Promise<UserExport> {
  const {
    profileRow,
    consentRows,
    screeningRows,
    programWeek,
    programHistory,
    setRows,
    finishRows,
    activityRows,
    activityCancelRows,
    checkinRows,
    adaptationRows,
    changeSetRows,
    stopFlagRows,
    weighInRows,
    waterRows,
    mealRows,
    mealIdeaDayRows,
    reminderRow,
    exerciseDislikeIds,
    exerciseLikeIds,
    feedbackRows,
    issuedInvites,
  } = await withUser(db, userId, async (tx) => ({
    profileRow: (await tx.select().from(profile).where(eq(profile.userId, userId)))[0],
    consentRows: await tx
      .select()
      .from(consent)
      .where(eq(consent.userId, userId))
      .orderBy(asc(consent.grantedAt)),
    screeningRows: await tx
      .select()
      .from(screening)
      .where(eq(screening.userId, userId))
      .orderBy(asc(screening.takenAt)),
    programWeek: await readProgram(tx, userId, now.toISOString().slice(0, 10)),
    programHistory: await readProgramHistory(tx, userId),
    setRows: await tx
      .select()
      .from(setLog)
      .where(eq(setLog.userId, userId))
      .orderBy(asc(setLog.createdAt), asc(setLog.setNumber)),
    finishRows: await tx
      .select()
      .from(sessionLog)
      .where(eq(sessionLog.userId, userId))
      .orderBy(asc(sessionLog.finishedAt)),
    activityRows: await tx
      .select()
      .from(activity)
      .where(eq(activity.userId, userId))
      .orderBy(asc(activity.loggedAt)),
    activityCancelRows: await tx
      .select()
      .from(activityCancel)
      .where(eq(activityCancel.userId, userId))
      .orderBy(asc(activityCancel.createdAt)),
    checkinRows: await tx
      .select()
      .from(checkin)
      .where(eq(checkin.userId, userId))
      .orderBy(asc(checkin.submittedAt)),
    adaptationRows: await readAdaptationRows(tx, userId),
    changeSetRows: await readExportedChangeSets(tx, userId),
    stopFlagRows: await tx
      .select()
      .from(stopFlag)
      .where(eq(stopFlag.userId, userId))
      .orderBy(asc(stopFlag.reportedAt)),
    weighInRows: await tx
      .select()
      .from(weighIn)
      .where(eq(weighIn.userId, userId))
      .orderBy(asc(weighIn.createdAt)),
    waterRows: await tx
      .select()
      .from(waterLog)
      .where(eq(waterLog.userId, userId))
      .orderBy(asc(waterLog.createdAt)),
    mealRows: await tx
      .select()
      .from(mealLog)
      .where(eq(mealLog.userId, userId))
      .orderBy(asc(mealLog.createdAt)),
    mealIdeaDayRows: await tx
      .select()
      .from(mealIdeaDay)
      .where(eq(mealIdeaDay.userId, userId))
      .orderBy(asc(mealIdeaDay.date)),
    reminderRow: (await tx.select().from(reminder).where(eq(reminder.userId, userId)))[0],
    exerciseDislikeIds: await readExerciseDislikeIds(tx, userId),
    exerciseLikeIds: await readExerciseLikeIds(tx, userId),
    feedbackRows: await tx
      .select()
      .from(feedback)
      .where(eq(feedback.userId, userId))
      .orderBy(asc(feedback.createdAt)),
    issuedInvites: await readIssuedInvites(tx, userId),
  }));

  // As the table owner, filtered by the user: a rejected sport is hidden from its requesters by
  // the `sport_visible` policy, but the request is still the user's data and is exported.
  const sportRequestRows = await db
    .select({
      sportId: sportRequest.sportId,
      name: sport.name,
      requestedAt: sportRequest.createdAt,
    })
    .from(sportRequest)
    .innerJoin(sport, eq(sport.id, sportRequest.sportId))
    .where(eq(sportRequest.userId, userId))
    .orderBy(asc(sportRequest.createdAt));

  const screenings = await Promise.all(
    screeningRows.map(async (row) => {
      const { answers } = storedAnswersSchema.parse(
        JSON.parse(await cipher.decrypt(row.answersEncrypted, userId)),
      );
      return { ...toSavedScreening(row), answers };
    }),
  );

  return userExportSchema.parse({
    exportedAt: new Date().toISOString(),
    profile: profileRow ? toSavedProfile(profileRow) : null,
    consents: consentRows.map((row) => ({
      purpose: row.purpose,
      textVersion: row.textVersion,
      locale: row.locale,
      grantedAt: row.grantedAt.toISOString(),
      withdrawnAt: row.withdrawnAt?.toISOString() ?? null,
    })),
    program: programWeek,
    programHistory,
    setLogs: setRows.map((row) => ({
      id: row.id,
      sessionId: row.sessionId,
      exerciseId: row.exerciseId,
      setNumber: row.setNumber,
      weightKg: row.weightKg,
      reps: row.reps,
      rpe: row.rpe,
      loggedAt: row.createdAt.toISOString(),
    })),
    sessionLogs: finishRows.map((row) => ({
      ...toFinishedSession(row),
      sessionId: row.sessionId,
    })),
    activities: activityRows.map(toLoggedActivity),
    activityCancels: activityCancelRows.map(({ activityId, reason, createdAt }) => ({
      activityId,
      reason,
      createdAt: createdAt.toISOString(),
    })),
    checkins: checkinRows.map(toCheckin),
    adaptations: adaptationRows.map(toExportedAdaptation),
    changeSets: changeSetRows,
    stopFlags: stopFlagRows.map((row) => ({
      id: row.id,
      flag: row.flag,
      date: row.date,
      area: row.bodyArea,
      sessionId: row.sessionId,
      reportedAt: row.reportedAt.toISOString(),
      confirmedAt: row.confirmedAt?.toISOString() ?? null,
    })),
    weighIns: weighInRows.map((row) => ({
      id: row.id,
      date: row.date,
      weightKg: row.weightKg,
      loggedAt: row.createdAt.toISOString(),
    })),
    nutritionSetup: profileRow ? toNutritionSetup(profileRow, true) : null,
    waterLogs: waterRows.map((row) => ({
      id: row.id,
      date: row.date,
      ml: row.ml,
      loggedAt: row.createdAt.toISOString(),
    })),
    mealLogs: mealRows.map((row) => ({
      id: row.id,
      date: row.date,
      slotIndex: row.slotIndex,
      status: row.status,
      templateId: row.templateId,
      ingredientId: row.ingredientId,
      loggedAt: row.createdAt.toISOString(),
    })),
    mealIdeaDays: mealIdeaDayRows.map((row) => ({
      date: row.date,
      dayType: row.dayType,
      ideas: row.ideas,
      model: row.model,
      promptVersion: row.promptVersion,
      anotherCount: row.anotherCount,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
    })),
    reminder: toExportedReminder(reminderRow),
    exerciseDislikes: exerciseDislikeIds,
    exerciseLikes: exerciseLikeIds,
    trainingStyle: profileRow?.trainingStyle ?? null,
    equipment: [...(profileRow?.equipment ?? [])].sort(),
    feedback: feedbackRows.map(toExportedFeedback),
    invitesIssued: issuedInvites,
    sportRequests: sportRequestRows.map((row) => ({
      sportId: row.sportId,
      name: row.name,
      requestedAt: row.requestedAt.toISOString(),
    })),
    screenings,
  });
}
