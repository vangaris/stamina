import {
  RequestType,
  type AnswerWeek4Request,
  type Mediator,
  type Request,
} from '@stamina/app-core';
import { RecordStatus, type AnswerWeek4 } from '@stamina/contracts';

/** A mediator that answers the week-4 requests from what the test sets, and records what was sent. */
export function createMockMediator() {
  const state = {
    /** What the server says about the prompt. */
    due: true,
    /** Requests to reject, by type. */
    errors: new Map<RequestType, Error>(),
  };
  const requests: Request[] = [];
  const answers: AnswerWeek4[] = [];

  async function answer(request: Request): Promise<unknown> {
    const error = state.errors.get(request.type as RequestType);
    if (error) throw error;
    switch (request.type) {
      case RequestType.GetFeedbackPrompt:
        return { due: state.due };
      case RequestType.AnswerWeek4:
        answers.push((request as AnswerWeek4Request).answer);
        return { status: RecordStatus.Saved, recorded: true };
      default:
        throw new Error(`unexpected request ${request.type}`);
    }
  }

  const mediator = {
    send: async (request: Request) => {
      requests.push(request);
      return answer(request);
    },
  } as Mediator;

  return { mediator, state, requests, answers };
}
