import type { z } from 'zod';
import type {
  changeSetListSchema,
  changeSetSchema,
  exportedChangeSetSchema,
  undoChangeSetResultSchema,
} from './change-set-schema.ts';
import type {
  checkinSchema,
  correctCheckinResultSchema,
  exportedCheckinSchema,
  latestCheckinResponseSchema,
  submitCheckinResultSchema,
  submitCheckinSchema,
} from './checkin-schema.ts';
import type {
  answerWeek4Schema,
  exportedFeedbackSchema,
  feedbackPromptSchema,
  recordFeedbackResultSchema,
  submitFeedbackSchema,
} from './feedback-schema.ts';
import type {
  exportedInviteSchema,
  invitesResponseSchema,
  issuedInviteSchema,
} from './invites-schema.ts';
import type {
  adviceRequestSchema,
  adviceResultSchema,
  adviceTopicSchema,
} from './advice-schema.ts';
import type { exerciseDislikesSchema } from './exercise-dislikes-schema.ts';
import type {
  changeOptionSchema,
  changeOptionsSchema,
  typedIdeaResultSchema,
  typedIdeaSchema,
} from './change-flow-schema.ts';
import type {
  acceptEventPrepResultSchema,
  eventPrepChangeSchema,
  eventPrepDraftSchema,
} from './event-prep-schema.ts';
import type { equipmentSchema } from './equipment-schema.ts';
import type { exerciseLikesSchema } from './exercise-likes-schema.ts';
import type { trainingStyleSchema } from './training-style-schema.ts';
import type {
  exportedReminderSchema,
  pushSubscriptionSchema,
  reminderSettingsSchema,
  reminderStateSchema,
} from './reminder-schema.ts';
import type { recheckScreeningSchema } from './recheck-screening-schema.ts';
import type {
  confirmDoctorSeenResultSchema,
  confirmDoctorSeenSchema,
  exportedStopFlagSchema,
  reportStopFlagResultSchema,
  reportStopFlagSchema,
  stopStateSchema,
} from './stop-flag-schema.ts';
import type { createProgramResultSchema } from './create-program-result-schema.ts';
import type {
  programBlockSchema,
  programExerciseSchema,
  programResponseSchema,
  programSessionSchema,
  programWeekSchema,
} from './program-schema.ts';
import type {
  launchSportDataSchema,
  sportDraftSchema,
  sportProfileSchema,
  sportSourceSchema,
} from './sport-profile-schema.ts';
import type { catalogSportSchema, sportListResponseSchema } from './catalog-sport-schema.ts';
import type {
  exerciseImageSchema,
  exerciseChoiceSchema,
  exerciseListResponseSchema,
  exerciseQuerySchema,
  exerciseSchema,
} from './exercise-schema.ts';
import type {
  consentGrantSchema,
  consentStateSchema,
  consentWithdrawalSchema,
} from './consent-schema.ts';
import type { getProfileResponseSchema } from './get-profile-response-schema.ts';
import type { healthResponseSchema } from './health-response-schema.ts';
import type { inviteCheckResponseSchema } from './invite-check-schema.ts';
import type { meResponseSchema } from './me-response-schema.ts';
import type { profileAnswersSchema } from './profile-answers-schema.ts';
import type { profileSubmissionSchema } from './profile-submission-schema.ts';
import type { recordDoctorOkResultSchema } from './record-doctor-ok-result-schema.ts';
import type { safetyStateSchema } from './safety-state-schema.ts';
import type { saveProfileResultSchema } from './save-profile-result-schema.ts';
import type { saveScreeningResultSchema } from './save-screening-result-schema.ts';
import type { savedProfileSchema } from './saved-profile-schema.ts';
import type { savedScreeningSchema } from './saved-screening-schema.ts';
import type { screeningSubmissionSchema } from './screening-submission-schema.ts';
import type {
  exportedActivitySchema,
  loggedActivitySchema,
  addEventResultSchema,
  addEventSchema,
  cancelEventResultSchema,
  logActivityResultSchema,
  logActivitySchema,
  plannedActivitySchema,
  weekLoadSchema,
  weeklyLoadSchema,
} from './activity-schema.ts';
import type { Calendar } from './calendar-schema.ts';
import type {
  acceptAdaptationResultSchema,
  acceptAdaptationSchema,
  adaptationChangeSchema,
  adaptationListSchema,
  adaptationSchema,
  declineAdaptationResultSchema,
  exportedAdaptationSchema,
  sessionRevisionRefSchema,
} from './adaptation-schema.ts';
import type { userExportSchema } from './user-export-schema.ts';
import type {
  progressSchema,
  progressVerdictSchema,
  progressWeekSchema,
} from './progress-schema.ts';
import type {
  nutritionMealSchema,
  foodDislikesSchema,
  foodLikesSchema,
  nutritionSetupSchema,
  nutritionStateSchema,
  saveNutritionSetupResultSchema,
} from './nutrition-schema.ts';
import type {
  exportedMealLogSchema,
  logMealResultSchema,
  logMealSchema,
} from './meal-log-schema.ts';
import type {
  exportedMealIdeaDaySchema,
  mealIdeaSchema,
  storedMealIdeaSchema,
} from './meal-idea-schema.ts';
import type { anotherIdeaResultSchema, anotherIdeaSchema } from './another-idea-schema.ts';
import type {
  exportedWaterLogSchema,
  logWaterResultSchema,
  logWaterSchema,
} from './water-schema.ts';
import type {
  exportedWeighInSchema,
  logWeighInResultSchema,
  logWeighInSchema,
} from './weigh-in-schema.ts';
import type {
  exerciseVariantSchema,
  finishedSessionSchema,
  finishSessionResultSchema,
  finishSessionSchema,
  loggedSetSchema,
  logSetResultSchema,
  logSetSchema,
  sessionDetailSchema,
  sessionExerciseSchema,
  sessionResponseSchema,
} from './session-schema.ts';

export type HealthResponse = z.infer<typeof healthResponseSchema>;
export type MeResponse = z.infer<typeof meResponseSchema>;
export type ProfileAnswers = z.infer<typeof profileAnswersSchema>;
export type ProfileSubmission = z.infer<typeof profileSubmissionSchema>;
export type SavedProfile = z.infer<typeof savedProfileSchema>;
export type SaveProfileResult = z.infer<typeof saveProfileResultSchema>;
export type GetProfileResponse = z.infer<typeof getProfileResponseSchema>;
export type InviteCheckResponse = z.infer<typeof inviteCheckResponseSchema>;
export type AdviceRequest = z.infer<typeof adviceRequestSchema>;
export type AdviceResult = z.infer<typeof adviceResultSchema>;
export type AdviceTopic = z.infer<typeof adviceTopicSchema>;
export type ExerciseImage = z.infer<typeof exerciseImageSchema>;
export type Exercise = z.infer<typeof exerciseSchema>;
export type ExerciseListResponse = z.infer<typeof exerciseListResponseSchema>;
/** One exercise as a picker shows it: the id a dislike is stored by and its names. */
export type ExerciseChoice = z.infer<typeof exerciseChoiceSchema>;
export type ExerciseQuery = z.infer<typeof exerciseQuerySchema>;
export type SportProfile = z.infer<typeof sportProfileSchema>;
export type SportSource = z.infer<typeof sportSourceSchema>;
export type SportDraft = z.infer<typeof sportDraftSchema>;
export type LaunchSportData = z.infer<typeof launchSportDataSchema>;
export type CatalogSport = z.infer<typeof catalogSportSchema>;
export type SportListResponse = z.infer<typeof sportListResponseSchema>;
export type ConsentGrant = z.infer<typeof consentGrantSchema>;
export type ConsentState = z.infer<typeof consentStateSchema>;
export type ConsentWithdrawal = z.infer<typeof consentWithdrawalSchema>;
export type ScreeningSubmission = z.infer<typeof screeningSubmissionSchema>;
export type SavedScreening = z.infer<typeof savedScreeningSchema>;
export type SafetyState = z.infer<typeof safetyStateSchema>;
export type SaveScreeningResult = z.infer<typeof saveScreeningResultSchema>;
export type RecheckScreening = z.infer<typeof recheckScreeningSchema>;
export type SubmitCheckin = z.infer<typeof submitCheckinSchema>;
export type Checkin = z.infer<typeof checkinSchema>;
export type SubmitCheckinResult = z.infer<typeof submitCheckinResultSchema>;
export type CorrectCheckinResult = z.infer<typeof correctCheckinResultSchema>;
export type ChangeSet = z.infer<typeof changeSetSchema>;
export type ChangeSetList = z.infer<typeof changeSetListSchema>;
export type UndoChangeSetResult = z.infer<typeof undoChangeSetResultSchema>;
export type ExportedChangeSet = z.infer<typeof exportedChangeSetSchema>;
export type LatestCheckinResponse = z.infer<typeof latestCheckinResponseSchema>;
export type ExportedCheckin = z.infer<typeof exportedCheckinSchema>;
export type SubmitFeedback = z.infer<typeof submitFeedbackSchema>;
export type AnswerWeek4 = z.infer<typeof answerWeek4Schema>;
export type RecordFeedbackResult = z.infer<typeof recordFeedbackResultSchema>;
export type FeedbackPrompt = z.infer<typeof feedbackPromptSchema>;
export type ExportedFeedback = z.infer<typeof exportedFeedbackSchema>;
export type IssuedInvite = z.infer<typeof issuedInviteSchema>;
export type InvitesResponse = z.infer<typeof invitesResponseSchema>;
export type ExportedInvite = z.infer<typeof exportedInviteSchema>;
export type ReminderSettings = z.infer<typeof reminderSettingsSchema>;
export type PushSubscriptionJson = z.infer<typeof pushSubscriptionSchema>;
export type ReminderState = z.infer<typeof reminderStateSchema>;
export type ExerciseDislikes = z.infer<typeof exerciseDislikesSchema>;
export type ExerciseLikes = z.infer<typeof exerciseLikesSchema>;
export type TrainingStyleChoice = z.infer<typeof trainingStyleSchema>;
export type ExportedReminder = z.infer<typeof exportedReminderSchema>;
export type ReportStopFlag = z.infer<typeof reportStopFlagSchema>;
export type StopStateResponse = z.infer<typeof stopStateSchema>;
export type ReportStopFlagResult = z.infer<typeof reportStopFlagResultSchema>;
export type ConfirmDoctorSeen = z.infer<typeof confirmDoctorSeenSchema>;
export type ConfirmDoctorSeenResult = z.infer<typeof confirmDoctorSeenResultSchema>;
export type ExportedStopFlag = z.infer<typeof exportedStopFlagSchema>;
export type RecordDoctorOkResult = z.infer<typeof recordDoctorOkResultSchema>;
export type UserExport = z.infer<typeof userExportSchema>;
export type ProgramExercise = z.infer<typeof programExerciseSchema>;
export type ProgramSession = z.infer<typeof programSessionSchema>;
export type ProgramBlock = z.infer<typeof programBlockSchema>;
export type ProgramWeek = z.infer<typeof programWeekSchema>;
export type ProgramResponse = z.infer<typeof programResponseSchema>;
export type CreateProgramResult = z.infer<typeof createProgramResultSchema>;
export type LogSet = z.infer<typeof logSetSchema>;
export type LoggedSet = z.infer<typeof loggedSetSchema>;
export type FinishSession = z.infer<typeof finishSessionSchema>;
export type FinishedSession = z.infer<typeof finishedSessionSchema>;
export type ExerciseVariant = z.infer<typeof exerciseVariantSchema>;
export type SessionExercise = z.infer<typeof sessionExerciseSchema>;
export type SessionDetail = z.infer<typeof sessionDetailSchema>;
export type SessionResponse = z.infer<typeof sessionResponseSchema>;
export type LogSetResult = z.infer<typeof logSetResultSchema>;
export type FinishSessionResult = z.infer<typeof finishSessionResultSchema>;
export type LogActivity = z.infer<typeof logActivitySchema>;
export type EventPrepChange = z.infer<typeof eventPrepChangeSchema>;
export type EventPrepDraft = z.infer<typeof eventPrepDraftSchema>;
export type AcceptEventPrepResult = z.infer<typeof acceptEventPrepResultSchema>;
export type AddEvent = z.infer<typeof addEventSchema>;
export type AddEventResult = z.infer<typeof addEventResultSchema>;
export type CancelEventResult = z.infer<typeof cancelEventResultSchema>;
export type LoggedActivity = z.infer<typeof loggedActivitySchema>;
export type ExportedActivity = z.infer<typeof exportedActivitySchema>;
export type LogActivityResult = z.infer<typeof logActivityResultSchema>;
export type PlannedActivity = z.infer<typeof plannedActivitySchema>;
export type WeeklyLoad = z.infer<typeof weeklyLoadSchema>;
export type WeekLoad = z.infer<typeof weekLoadSchema>;
export type ProgressWeek = z.infer<typeof progressWeekSchema>;
export type ProgressVerdict = z.infer<typeof progressVerdictSchema>;
export type Progress = z.infer<typeof progressSchema>;
export type LogWeighIn = z.infer<typeof logWeighInSchema>;
export type LogWeighInResult = z.infer<typeof logWeighInResultSchema>;
export type ExportedWeighIn = z.infer<typeof exportedWeighInSchema>;
export type FoodDislikes = z.infer<typeof foodDislikesSchema>;
export type FoodLikes = z.infer<typeof foodLikesSchema>;
export type EquipmentChoice = z.infer<typeof equipmentSchema>;
export type NutritionSetup = z.infer<typeof nutritionSetupSchema>;
export type NutritionMeal = z.infer<typeof nutritionMealSchema>;
export type NutritionState = z.infer<typeof nutritionStateSchema>;
export type SaveNutritionSetupResult = z.infer<typeof saveNutritionSetupResultSchema>;
export type LogWater = z.infer<typeof logWaterSchema>;
export type LogWaterResult = z.infer<typeof logWaterResultSchema>;
export type ExportedWaterLog = z.infer<typeof exportedWaterLogSchema>;
export type LogMeal = z.infer<typeof logMealSchema>;
export type LogMealResult = z.infer<typeof logMealResultSchema>;
export type ExportedMealLog = z.infer<typeof exportedMealLogSchema>;
export type NutritionMealIdea = z.infer<typeof mealIdeaSchema>;
export type StoredMealIdea = z.infer<typeof storedMealIdeaSchema>;
export type ExportedMealIdeaDay = z.infer<typeof exportedMealIdeaDaySchema>;
export type AnotherIdea = z.infer<typeof anotherIdeaSchema>;
export type AnotherIdeaResult = z.infer<typeof anotherIdeaResultSchema>;
export type SessionRevisionRef = z.infer<typeof sessionRevisionRefSchema>;
export type AdaptationChange = z.infer<typeof adaptationChangeSchema>;
export type Adaptation = z.infer<typeof adaptationSchema>;
export type AdaptationList = z.infer<typeof adaptationListSchema>;
export type ChangeOptionView = z.infer<typeof changeOptionSchema>;
export type ChangeOptions = z.infer<typeof changeOptionsSchema>;
export type TypedIdea = z.infer<typeof typedIdeaSchema>;
export type TypedIdeaResultView = z.infer<typeof typedIdeaResultSchema>;
export type AcceptAdaptation = z.infer<typeof acceptAdaptationSchema>;
export type AcceptAdaptationResult = z.infer<typeof acceptAdaptationResultSchema>;
export type DeclineAdaptationResult = z.infer<typeof declineAdaptationResultSchema>;
export type ExportedAdaptation = z.infer<typeof exportedAdaptationSchema>;

export interface ApiClientOptions {
  baseUrl: string;
  fetch?: typeof fetch;
  /** Called before each authenticated request; a returned token is sent as `Authorization: Bearer`. */
  getToken?: () => Promise<string | undefined>;
}

/**
 * Typed client: every response is validated at runtime before it reaches a caller.
 * Authenticated calls throw `ApiError` on a non-2xx answer, except where a method says its
 * rejection is part of the result.
 */
export interface ApiClient {
  health(): Promise<HealthResponse>;
  me(): Promise<MeResponse>;
  /** No sign-in needed. */
  checkInvite(code: string): Promise<InviteCheckResponse>;
  /** The signed-in person's own invite codes, topped up to the cap on read; `eligible` is false (and there are none) until they are active. */
  getInvites(): Promise<InvitesResponse>;
  /** The signed-in user's profile, or `null` before onboarding. */
  getProfile(): Promise<SavedProfile | null>;
  /** A turned-away applicant (`422`) is a `Rejected` result, not an error. */
  saveProfile(submission: ProfileSubmission): Promise<SaveProfileResult>;
  /** Consents given at the current text version and the latest Screening. */
  getSafety(): Promise<SafetyState>;
  /** Records one consent (a new row; an already-granted purpose at this version is left as is). */
  grantConsent(grant: ConsentGrant): Promise<ConsentState>;
  /** Takes the health-data consent back: processing stops, nothing is deleted. Answers with the purposes still granted; withdrawing twice is harmless. */
  withdrawConsent(withdrawal: ConsentWithdrawal): Promise<ConsentState>;
  /** Missing consent (`422`) is a `Rejected` result, not an error. */
  saveScreening(submission: ScreeningSubmission): Promise<SaveScreeningResult>;
  /** Answers the asked-again questions; the rest carries over. No earlier Screening (`422`) is a `Rejected` result, not an error. */
  recheckScreening(recheck: RecheckScreening): Promise<SaveScreeningResult>;
  /** A repeat of a Check-in id the server has is ignored (`recorded` false). */
  submitCheckin(checkin: SubmitCheckin): Promise<SubmitCheckinResult>;
  /** The latest Check-in, or `null` before the first. */
  getLatestCheckin(): Promise<Checkin | null>;
  /** A newer Check-in for a day that already has one (the newest of a day counts); `422` is a `Rejected` result, not an error. */
  correctCheckin(checkin: SubmitCheckin): Promise<CorrectCheckinResult>;
  /** Sends a note; a repeat of a feedback id the server has is ignored (`recorded` false). */
  submitFeedback(feedback: SubmitFeedback): Promise<RecordFeedbackResult>;
  /** Whether the week-4 prompt is due: the person is in their days 22 to 28 and has not answered. */
  getFeedbackPrompt(): Promise<FeedbackPrompt>;
  /** Answers the week-4 prompt once; a repeat of the answer's id is ignored (`recorded` false). Another answer (`409`) or one outside days 22 to 28 (`400`) is an `ApiError`. */
  answerWeek4(answer: AnswerWeek4): Promise<RecordFeedbackResult>;
  /** The reminder settings, whether a device is registered, and the key a browser subscribes with. */
  getReminders(): Promise<ReminderState>;
  /** Saves the settings (one row per person; the last save wins). */
  saveReminders(settings: ReminderSettings): Promise<ReminderState>;
  /** Registers this device for push, replacing an earlier registration. */
  savePushSubscription(subscription: PushSubscriptionJson): Promise<ReminderState>;
  /** Removes the registered device; the reminder then goes by email. */
  removePushSubscription(): Promise<ReminderState>;
  /** A repeat of a stop flag id the server has is ignored (`recorded` false). */
  reportStopFlag(flag: ReportStopFlag): Promise<ReportStopFlagResult>;
  /** "A doctor has seen me": ends the open pauses of the kinds the person saw; others stay. */
  confirmDoctorSeen(confirm: ConfirmDoctorSeen): Promise<ConfirmDoctorSeenResult>;
  /** `422` (no referral, or pregnancy) is a `Rejected` result, not an error. */
  recordDoctorOk(): Promise<RecordDoctorOkResult>;
  /** One ready-made question about one item of the plan; always an answer: text, or why there is none. */
  advise(request: AdviceRequest): Promise<AdviceResult>;
  /** Every exercise of the library as a picker shows it, in the library's order. */
  listExercises(): Promise<ExerciseChoice[]>;
  /** The exercises the person does not want in their plan, sorted. */
  getExerciseDislikes(): Promise<ExerciseDislikes>;
  /** Replaces the list (an id not in the library is a `400` `ApiError`) and answers with the stored list. */
  saveExerciseDislikes(dislikes: ExerciseDislikes): Promise<ExerciseDislikes>;
  getExerciseLikes(): Promise<ExerciseLikes>;
  saveExerciseLikes(likes: ExerciseLikes): Promise<ExerciseLikes>;
  getTrainingStyle(): Promise<TrainingStyleChoice>;
  saveTrainingStyle(choice: TrainingStyleChoice): Promise<TrainingStyleChoice>;
  /** The first week of the signed-in user's Program, or `null` before one is created. */
  getProgram(): Promise<ProgramWeek | null>;
  /** Creates the Program if there is none (a repeat returns the stored one); `422` is a `Rejected` result, not an error. */
  createProgram(): Promise<CreateProgramResult>;
  /** One Session with what is logged so far; `ApiError` 404 when it is not the signed-in user's. */
  getSession(sessionId: string): Promise<SessionDetail>;
  /** A repeat of a set id the server has is ignored (`recorded` false); `422` is a `Rejected` result, not an error. */
  logSet(sessionId: string, set: LogSet): Promise<LogSetResult>;
  /** A second finish is ignored and returns the stored one (`recorded` false). */
  finishSession(sessionId: string, finish: FinishSession): Promise<FinishSessionResult>;
  /** A repeat of an Activity id the server has is ignored (`recorded` false); `422` is a `Rejected` result, not an error. */
  logActivity(activity: LogActivity): Promise<LogActivityResult>;
  addEvent(event: AddEvent): Promise<AddEventResult>;
  cancelEvent(activityId: string): Promise<CancelEventResult>;
  getEventPrep(activityId: string): Promise<EventPrepDraft>;
  acceptEventPrep(activityId: string): Promise<AcceptEventPrepResult>;
  /** The week that holds today: its Load, the average of the weeks before, and its Activities. */
  getWeekLoad(): Promise<WeekLoad>;
  /** One cell per day from `from` to `to` (`YYYY-MM-DD`, both included, at most 42 days); a longer range is an `ApiError` 400. */
  getCalendar(from: string, to: string): Promise<Calendar>;
  /** The week that holds today against the person's usual: Sessions, Activities, the Load bars, the verdict and whether a weigh-in is due. */
  getProgress(): Promise<Progress>;
  /** Stores one weigh-in (kilograms). A weight outside the accepted range or a day too far ahead or too far back is an `ApiError` 400. */
  logWeighIn(weighIn: LogWeighIn): Promise<LogWeighInResult>;
  /** What Meals shows for the person's calendar day (`YYYY-MM-DD`): locked, off, or the day's targets with water so far. A day too far ahead is an `ApiError` 400. */
  /** `storedIdeasOnly` asks for what is stored (or the rules' templates) at once, with no AI call. */
  getNutrition(date: string, options?: { storedIdeasOnly?: boolean }): Promise<NutritionState>;
  /** Saves the Unlock Meals setup; `422` (Nutrition off, or a body direction without a body-composition Goal) is a `Rejected` result, not an error. */
  saveNutritionSetup(setup: NutritionSetup): Promise<SaveNutritionSetupResult>;
  /** Replaces the foods the person does not want, after the Unlock Meals setup (`404` before it and `422` while Nutrition is off are an `ApiError`). */
  saveFoodDislikes(dislikes: FoodDislikes): Promise<FoodDislikes>;
  saveFoodLikes(likes: FoodLikes): Promise<FoodLikes>;
  getEquipment(): Promise<EquipmentChoice>;
  saveEquipment(choice: EquipmentChoice): Promise<EquipmentChoice>;
  /** A repeat of a water log id the server has returns the stored row and counts once. A day too far ahead is an `ApiError` 400; while the latest Screening has Nutrition off it is an `ApiError` 422 and nothing is stored. */
  logWater(water: LogWater): Promise<LogWaterResult>;
  /** A repeat of a meal log id the server has returns the stored row and stores nothing new; the latest log of a slot wins. A day too far ahead is an `ApiError` 400; while the latest Screening has Nutrition off it is an `ApiError` 422 and nothing is stored. */
  logMeal(meal: LogMeal): Promise<LogMealResult>;
  /** Another idea for one meal slot: the first three a day ask the AI (templates when it fails or is capped), later ones rotate to the next unseen template. `422` (Nutrition off, the setup not saved, or the slot has a meal logged) is a `Rejected` result, not an error; a slot the day does not have or a date other than yesterday, today or tomorrow is an `ApiError` 400. */
  anotherIdea(input: AnotherIdea): Promise<AnotherIdeaResult>;
  /** The pending Adaptation suggestions that still apply, oldest first. The server evaluates the rules first. */
  getAdaptations(): Promise<AdaptationList>;
  /**
   * Accepts a suggestion: the Program changes (new Session revisions). A repeat of an accept the
   * server has is ignored (`recorded` false); `422` (stale, or declined) is a `Rejected` result, not an error.
   */
  acceptAdaptation(adaptationId: string, accept: AcceptAdaptation): Promise<AcceptAdaptationResult>;
  /** Declines a suggestion ("Keep my plan"); a repeat is ignored (`recorded` false); `422` (accepted already) is a `Rejected` result, not an error. */
  declineAdaptation(adaptationId: string): Promise<DeclineAdaptationResult>;
  getChangeOptions(adaptationId: string): Promise<ChangeOptions>;
  interpretIdea(adaptationId: string, idea: TypedIdea): Promise<TypedIdeaResultView>;
  /** The person's latest accepted changes to the Program, newest first. */
  getChangeSets(): Promise<ChangeSetList>;
  /** Undoes one accepted change; a repeat of an undo the server has is ignored (`recorded` false); `422` is a `Rejected` result, not an error. */
  undoChangeSet(changeSetId: string): Promise<UndoChangeSetResult>;
  /** Everything Stamina holds about the signed-in user. */
  exportData(): Promise<UserExport>;
  /** Hard-deletes the signed-in user's rows. Resolves once they are gone. */
  deleteAccount(): Promise<void>;
}
