import { ChangeSetRejection } from '@stamina/contracts';
import { AdaptationChangeKind, AdaptationRule } from '@stamina/domain';
import { RoutePath } from '../../enums/route-path.ts';
import { AdaptationMessageKey } from './enums/adaptation-message-key.ts';

/** What a refused Undo says: the message for its reason. */
export const UNDO_REFUSAL_KEYS: Readonly<Record<ChangeSetRejection, AdaptationMessageKey>> = {
  [ChangeSetRejection.SessionStarted]: AdaptationMessageKey.UndoSessionStarted,
  [ChangeSetRejection.Changed]: AdaptationMessageKey.UndoChanged,
  [ChangeSetRejection.WindowPassed]: AdaptationMessageKey.UndoWindowPassed,
};

/** The message that words each kind of change. */
export const CHANGE_MESSAGE_KEYS: Record<AdaptationChangeKind, string> = {
  [AdaptationChangeKind.MoveSession]: 'adaptation.change.move-session',
  [AdaptationChangeKind.SwapToRecovery]: 'adaptation.change.swap-to-recovery',
  [AdaptationChangeKind.DropSet]: 'adaptation.change.drop-set',
  [AdaptationChangeKind.LightenSession]: 'adaptation.change.lighten-session',
  [AdaptationChangeKind.SwapExercises]: 'adaptation.change.swap-exercises',
  [AdaptationChangeKind.DeloadWeek]: 'adaptation.change.deload-week',
  [AdaptationChangeKind.RepeatWeek]: 'adaptation.change.repeat-week',
  [AdaptationChangeKind.RestartBlock]: 'adaptation.change.restart-block',
};

/** The message that explains each rule's suggestion, filled from the suggestion's `params`. */
export const REASON_MESSAGE_KEYS: Record<AdaptationRule, string> = {
  [AdaptationRule.UnplannedActivity]: 'adaptation.reason.unplanned-activity',
  [AdaptationRule.PoorCheckin]: 'adaptation.reason.poor-checkin',
  [AdaptationRule.SoreArea]: 'adaptation.reason.sore-area',
  [AdaptationRule.LowSleep]: 'adaptation.reason.low-sleep',
  [AdaptationRule.LowEnergy]: 'adaptation.reason.low-energy',
  [AdaptationRule.DeloadLoad]: 'adaptation.reason.deload-load',
  [AdaptationRule.DeloadCheckins]: 'adaptation.reason.deload-checkins',
  [AdaptationRule.DeloadEffort]: 'adaptation.reason.deload-effort',
  [AdaptationRule.RepeatWeek]: 'adaptation.reason.repeat-week',
  [AdaptationRule.RestartBlock]: 'adaptation.reason.restart-block',
  // Prep is never raised as a suggestion; this keeps the map total.
  [AdaptationRule.EventPrep]: 'adaptation.reason.event-prep',
};

export const ROUTE_WHEN_SIGNED_OUT = RoutePath.Start;
