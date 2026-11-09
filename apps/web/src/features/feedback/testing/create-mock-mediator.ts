import {
  QUEUED_RESULT,
  RequestType,
  type Mediator,
  type Queued,
  type Request,
  type SubmitFeedbackRequest,
} from '@stamina/app-core';
import { RecordStatus, type RecordFeedbackResult, type SubmitFeedback } from '@stamina/contracts';

/** What the mock answers to the next `SubmitFeedback`: a result, or an error to reject with. */
export type MockFeedbackOutcome = RecordFeedbackResult | Queued | Error;

export { QUEUED_RESULT as QUEUED };

export const SAVED: RecordFeedbackResult = { status: RecordStatus.Saved, recorded: true };

/** A mediator that answers "submit feedback" from what the test sets, and records what was sent. */
export function createMockMediator() {
  const state = {
    /** Undefined: answer with a saved result. */
    outcome: undefined as MockFeedbackOutcome | undefined,
  };
  const requests: Request[] = [];
  const sent: SubmitFeedback[] = [];

  const mediator = {
    send: async (request: Request) => {
      requests.push(request);
      if (request.type !== RequestType.SubmitFeedback) {
        throw new Error(`unexpected request ${request.type}`);
      }
      sent.push((request as SubmitFeedbackRequest).feedback);
      if (state.outcome instanceof Error) throw state.outcome;
      return state.outcome ?? SAVED;
    },
  } as Mediator;

  return { mediator, state, requests, sent };
}
