import { ApiPath } from '../enums/api-path.ts';
import type { FeedbackSubpath } from '../enums/feedback-subpath.ts';

/** `/feedback`, or `/feedback/prompt`, `/feedback/week4`; shared by the client and the server's routes. */
export function feedbackPath(subpath?: FeedbackSubpath): string {
  return subpath === undefined ? ApiPath.Feedback : `${ApiPath.Feedback}/${subpath}`;
}
