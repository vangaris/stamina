import { RoutePath } from '../../enums/route-path.ts';
import { FeedbackMessageKey } from './enums/feedback-message-key.ts';
import { FeedbackStatus } from './enums/feedback-status.ts';

export const ROUTE_WHEN_SIGNED_OUT = RoutePath.Start;

/** Visible lines of the message box. */
export const FEEDBACK_ROWS = 5;

/** What the sheet says after each outcome of sending. */
export const MESSAGE_FOR_STATUS: Partial<Record<FeedbackStatus, FeedbackMessageKey>> = {
  [FeedbackStatus.Sent]: FeedbackMessageKey.Sent,
  [FeedbackStatus.Queued]: FeedbackMessageKey.Queued,
  [FeedbackStatus.Failed]: FeedbackMessageKey.Failed,
};

/** The sheet shows the thanks, not the form, in these. */
export const DONE_STATUSES: readonly FeedbackStatus[] = [
  FeedbackStatus.Sent,
  FeedbackStatus.Queued,
];
