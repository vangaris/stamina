import { ConsentPurpose, ScreeningQuestion } from '@stamina/domain';
import { Locale } from '@stamina/i18n';
import { z } from 'zod';
import { exportedProgramSchema } from './program-history-schema.ts';
import { programWeekSchema } from './program-schema.ts';
import { savedProfileSchema } from './saved-profile-schema.ts';
import { exportedActivityCancelSchema, exportedActivitySchema } from './activity-schema.ts';
import { exportedAdaptationSchema } from './adaptation-schema.ts';
import { exportedChangeSetSchema } from './change-set-schema.ts';
import { exportedCheckinSchema } from './checkin-schema.ts';
import { exportedFeedbackSchema } from './feedback-schema.ts';
import { exportedInviteSchema } from './invites-schema.ts';
import { exportedStopFlagSchema } from './stop-flag-schema.ts';
import { savedScreeningSchema } from './saved-screening-schema.ts';
import { exportedFinishSchema, exportedSetSchema } from './session-schema.ts';
import { exportedWeighInSchema } from './weigh-in-schema.ts';
import { nutritionSetupSchema } from './nutrition-schema.ts';
import { exportedMealLogSchema } from './meal-log-schema.ts';
import { exportedMealIdeaDaySchema } from './meal-idea-schema.ts';
import { exportedWaterLogSchema } from './water-schema.ts';
import { exerciseDislikesSchema } from './exercise-dislikes-schema.ts';
import { equipmentSchema } from './equipment-schema.ts';
import { exerciseLikesSchema } from './exercise-likes-schema.ts';
import { trainingStyleSchema } from './training-style-schema.ts';
import { exportedReminderSchema } from './reminder-schema.ts';

/**
 * Everything Stamina holds about the signed-in user, as JSON. Screening answers are decrypted
 * here and nowhere else.
 */
export const userExportSchema = z.object({
  exportedAt: z.iso.datetime(),
  profile: savedProfileSchema.nullable(),
  consents: z.array(
    z.object({
      purpose: z.enum(ConsentPurpose),
      textVersion: z.string(),
      locale: z.enum(Locale),
      grantedAt: z.iso.datetime(),
      withdrawnAt: z.iso.datetime().nullable(),
    }),
  ),
  /** The sports the person asked for under "Other", with the name of each. */
  sportRequests: z.array(
    z.object({
      sportId: z.string(),
      name: z.string(),
      requestedAt: z.iso.datetime(),
    }),
  ),
  /** The generated Program week, or `null` before the person has one. */
  program: programWeekSchema.nullable(),
  /** Every stored Program row: all Blocks, weeks and revisions of each Session (the ones logged sets point at), oldest first. */
  programHistory: z.array(exportedProgramSchema),
  /** Every set the person logged, oldest first. */
  setLogs: z.array(exportedSetSchema),
  /** Every Session the person finished, oldest first. */
  sessionLogs: z.array(exportedFinishSchema),
  /** Every Activity the person logged, oldest first. */
  activities: z.array(exportedActivitySchema),
  /** Events that left the calendar, cancelled or played. */
  activityCancels: z.array(exportedActivityCancelSchema),
  /** Every Check-in the person sent, oldest first. */
  checkins: z.array(exportedCheckinSchema),
  /** Every Adaptation suggested to the person, decided or not, oldest first. */
  adaptations: z.array(exportedAdaptationSchema),
  /** Every accepted change to the Program, with the Sessions it made and when it was undone, oldest first. */
  changeSets: z.array(exportedChangeSetSchema),
  /** Every stop flag the person reported, oldest first. */
  stopFlags: z.array(exportedStopFlagSchema),
  /** Every weigh-in the person logged, oldest first. */
  weighIns: z.array(exportedWeighInSchema),
  /** The Unlock Meals setup (weight is the basis weight the targets use), or `null` before it. */
  nutritionSetup: nutritionSetupSchema.nullable(),
  /** Every water log the person made, oldest first. */
  waterLogs: z.array(exportedWaterLogSchema),
  /** Every meal log the person made (status and the dish they saw), oldest first. */
  mealLogs: z.array(exportedMealLogSchema),
  /** The meal ideas stored per day (AI ideas in full, 'another idea' templates), oldest day first. */
  mealIdeaDays: z.array(exportedMealIdeaDaySchema),
  /** The daily reminder: its settings and whether a device is registered (never the push keys), or `null` before the person saved any. */
  reminder: exportedReminderSchema.nullable(),
  /** The exercises the person marked as disliked, as library ids, sorted. */
  exerciseDislikes: exerciseDislikesSchema.shape.exerciseIds,
  exerciseLikes: exerciseLikesSchema.shape.exerciseIds,
  trainingStyle: trainingStyleSchema.shape.style,
  /** The equipment the person said they have; empty when they have not said. */
  equipment: equipmentSchema.shape.equipment,
  /** Every note and week-4 answer the person sent, oldest first. */
  feedback: z.array(exportedFeedbackSchema),
  /** Every invite code the person issued, oldest first; whether it was used, never by whom. */
  invitesIssued: z.array(exportedInviteSchema),
  screenings: z.array(
    savedScreeningSchema.extend({
      answers: z.record(z.enum(ScreeningQuestion), z.boolean()),
    }),
  ),
});
