import { RequestType } from './enums/request-type.ts';
import { acceptAdaptationDefinition } from './handlers/accept-adaptation.ts';
import { declineAdaptationDefinition } from './handlers/decline-adaptation.ts';
import { getAdaptationsDefinition } from './handlers/get-adaptations.ts';
import { confirmDoctorSeenDefinition } from './handlers/confirm-doctor-seen.ts';
import { getLatestCheckinDefinition } from './handlers/get-latest-checkin.ts';
import { recheckScreeningDefinition } from './handlers/recheck-screening.ts';
import { reportStopFlagDefinition } from './handlers/report-stop-flag.ts';
import { submitCheckinDefinition } from './handlers/submit-checkin.ts';
import { checkInviteDefinition } from './handlers/check-invite.ts';
import { deleteAccountDefinition } from './handlers/delete-account.ts';
import { createProgramDefinition } from './handlers/create-program.ts';
import { exportDataDefinition } from './handlers/export-data.ts';
import { getHealthDefinition } from './handlers/get-health.ts';
import { getProgramDefinition } from './handlers/get-program.ts';
import { getProfileDefinition } from './handlers/get-profile.ts';
import { getSafetyDefinition } from './handlers/get-safety.ts';
import { getSessionDefinition } from './handlers/get-session.ts';
import { getSessionDetailDefinition } from './handlers/get-session-detail.ts';
import { finishSessionDefinition } from './handlers/finish-session.ts';
import { correctCheckinDefinition } from './handlers/correct-checkin.ts';
import { getCalendarDefinition } from './handlers/get-calendar.ts';
import { getChangeSetsDefinition } from './handlers/get-change-sets.ts';
import { undoChangeSetDefinition } from './handlers/undo-change-set.ts';
import { getWeekLoadDefinition } from './handlers/get-week-load.ts';
import { getNutritionDefinition } from './handlers/get-nutrition.ts';
import { getProgressDefinition } from './handlers/get-progress.ts';
import { logActivityDefinition } from './handlers/log-activity.ts';
import { logMealDefinition } from './handlers/log-meal.ts';
import { logWaterDefinition } from './handlers/log-water.ts';
import { logWeighInDefinition } from './handlers/log-weigh-in.ts';
import { anotherIdeaDefinition } from './handlers/another-idea.ts';
import { adviseDefinition } from './handlers/advise.ts';
import { getExerciseDislikesDefinition } from './handlers/get-exercise-dislikes.ts';
import { acceptEventPrepDefinition } from './handlers/accept-event-prep.ts';
import { getEventPrepDefinition } from './handlers/get-event-prep.ts';
import { addEventDefinition } from './handlers/add-event.ts';
import { cancelEventDefinition } from './handlers/cancel-event.ts';
import { getChangeOptionsDefinition } from './handlers/get-change-options.ts';
import { interpretIdeaDefinition } from './handlers/interpret-idea.ts';
import { getExerciseLikesDefinition } from './handlers/get-exercise-likes.ts';
import { getTrainingStyleDefinition } from './handlers/get-training-style.ts';
import { listExercisesDefinition } from './handlers/list-exercises.ts';
import { saveExerciseDislikesDefinition } from './handlers/save-exercise-dislikes.ts';
import { saveExerciseLikesDefinition } from './handlers/save-exercise-likes.ts';
import { saveTrainingStyleDefinition } from './handlers/save-training-style.ts';
import { getEquipmentDefinition } from './handlers/get-equipment.ts';
import { saveEquipmentDefinition } from './handlers/save-equipment.ts';
import { saveFoodLikesDefinition } from './handlers/save-food-likes.ts';
import { saveFoodDislikesDefinition } from './handlers/save-food-dislikes.ts';
import { saveNutritionSetupDefinition } from './handlers/save-nutrition-setup.ts';
import { logSetDefinition } from './handlers/log-set.ts';
import { grantConsentDefinition } from './handlers/grant-consent.ts';
import { withdrawConsentDefinition } from './handlers/withdraw-consent.ts';
import { recordDoctorOkDefinition } from './handlers/record-doctor-ok.ts';
import { requestEmailCodeDefinition } from './handlers/request-email-code.ts';
import { saveProfileDefinition } from './handlers/save-profile.ts';
import { saveScreeningDefinition } from './handlers/save-screening.ts';
import { signOutDefinition } from './handlers/sign-out.ts';
import { startGoogleSignInDefinition } from './handlers/start-google-sign-in.ts';
import { verifyEmailCodeDefinition } from './handlers/verify-email-code.ts';
import { getAccountEmailDefinition } from './handlers/get-account-email.ts';
import { getRemindersDefinition } from './handlers/get-reminders.ts';
import { removePushSubscriptionDefinition } from './handlers/remove-push-subscription.ts';
import { savePushSubscriptionDefinition } from './handlers/save-push-subscription.ts';
import { saveRemindersDefinition } from './handlers/save-reminders.ts';
import { answerWeek4Definition } from './handlers/answer-week4.ts';
import { getFeedbackPromptDefinition } from './handlers/get-feedback-prompt.ts';
import { getInvitesDefinition } from './handlers/get-invites.ts';
import { submitFeedbackDefinition } from './handlers/submit-feedback.ts';
import type { RequestRegistry, Services, Stores } from './types.ts';

/** Every request the app handles, by type: the mediator routes with it and the sync replays with it. */
export function createAppRegistry(): RequestRegistry<Services, Stores> {
  return {
    [RequestType.GetHealth]: getHealthDefinition,
    [RequestType.RequestEmailCode]: requestEmailCodeDefinition,
    [RequestType.VerifyEmailCode]: verifyEmailCodeDefinition,
    [RequestType.StartGoogleSignIn]: startGoogleSignInDefinition,
    [RequestType.SignOut]: signOutDefinition,
    [RequestType.GetSession]: getSessionDefinition,
    [RequestType.CheckInvite]: checkInviteDefinition,
    [RequestType.GetProfile]: getProfileDefinition,
    [RequestType.SaveProfile]: saveProfileDefinition,
    [RequestType.GetSafety]: getSafetyDefinition,
    [RequestType.GrantConsent]: grantConsentDefinition,
    [RequestType.WithdrawConsent]: withdrawConsentDefinition,
    [RequestType.SaveScreening]: saveScreeningDefinition,
    [RequestType.RecordDoctorOk]: recordDoctorOkDefinition,
    [RequestType.ExportData]: exportDataDefinition,
    [RequestType.DeleteAccount]: deleteAccountDefinition,
    [RequestType.GetProgram]: getProgramDefinition,
    [RequestType.Advise]: adviseDefinition,
    [RequestType.ListExercises]: listExercisesDefinition,
    [RequestType.GetExerciseDislikes]: getExerciseDislikesDefinition,
    [RequestType.SaveExerciseDislikes]: saveExerciseDislikesDefinition,
    [RequestType.GetExerciseLikes]: getExerciseLikesDefinition,
    [RequestType.SaveExerciseLikes]: saveExerciseLikesDefinition,
    [RequestType.GetTrainingStyle]: getTrainingStyleDefinition,
    [RequestType.GetChangeOptions]: getChangeOptionsDefinition,
    [RequestType.AddEvent]: addEventDefinition,
    [RequestType.CancelEvent]: cancelEventDefinition,
    [RequestType.GetEventPrep]: getEventPrepDefinition,
    [RequestType.AcceptEventPrep]: acceptEventPrepDefinition,
    [RequestType.InterpretIdea]: interpretIdeaDefinition,
    [RequestType.SaveTrainingStyle]: saveTrainingStyleDefinition,
    [RequestType.CreateProgram]: createProgramDefinition,
    [RequestType.GetSessionDetail]: getSessionDetailDefinition,
    [RequestType.LogSet]: logSetDefinition,
    [RequestType.FinishSession]: finishSessionDefinition,
    [RequestType.LogActivity]: logActivityDefinition,
    [RequestType.GetWeekLoad]: getWeekLoadDefinition,
    [RequestType.GetProgress]: getProgressDefinition,
    [RequestType.GetCalendar]: getCalendarDefinition,
    [RequestType.LogWeighIn]: logWeighInDefinition,
    [RequestType.GetNutrition]: getNutritionDefinition,
    [RequestType.SaveNutritionSetup]: saveNutritionSetupDefinition,
    [RequestType.SaveFoodDislikes]: saveFoodDislikesDefinition,
    [RequestType.SaveFoodLikes]: saveFoodLikesDefinition,
    [RequestType.GetEquipment]: getEquipmentDefinition,
    [RequestType.SaveEquipment]: saveEquipmentDefinition,
    [RequestType.AnotherIdea]: anotherIdeaDefinition,
    [RequestType.LogWater]: logWaterDefinition,
    [RequestType.LogMeal]: logMealDefinition,
    [RequestType.SubmitCheckin]: submitCheckinDefinition,
    [RequestType.GetLatestCheckin]: getLatestCheckinDefinition,
    [RequestType.CorrectCheckin]: correctCheckinDefinition,
    [RequestType.GetChangeSets]: getChangeSetsDefinition,
    [RequestType.UndoChangeSet]: undoChangeSetDefinition,
    [RequestType.ReportStopFlag]: reportStopFlagDefinition,
    [RequestType.ConfirmDoctorSeen]: confirmDoctorSeenDefinition,
    [RequestType.RecheckScreening]: recheckScreeningDefinition,
    [RequestType.GetAdaptations]: getAdaptationsDefinition,
    [RequestType.AcceptAdaptation]: acceptAdaptationDefinition,
    [RequestType.DeclineAdaptation]: declineAdaptationDefinition,
    [RequestType.GetReminders]: getRemindersDefinition,
    [RequestType.SaveReminders]: saveRemindersDefinition,
    [RequestType.SavePushSubscription]: savePushSubscriptionDefinition,
    [RequestType.RemovePushSubscription]: removePushSubscriptionDefinition,
    [RequestType.GetAccountEmail]: getAccountEmailDefinition,
    [RequestType.GetInvites]: getInvitesDefinition,
    [RequestType.SubmitFeedback]: submitFeedbackDefinition,
    [RequestType.GetFeedbackPrompt]: getFeedbackPromptDefinition,
    [RequestType.AnswerWeek4]: answerWeek4Definition,
  } satisfies Record<RequestType, unknown>;
}
