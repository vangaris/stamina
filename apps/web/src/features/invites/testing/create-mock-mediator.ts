import { RequestType, type Mediator, type Request } from '@stamina/app-core';
import type { InvitesResponse } from '@stamina/contracts';

/** A mediator that answers "get invites" from what the test sets. */
export function createMockMediator() {
  const state = {
    answer: { eligible: false } as InvitesResponse,
    error: undefined as Error | undefined,
  };
  const requests: Request[] = [];

  const mediator = {
    send: async (request: Request) => {
      requests.push(request);
      if (request.type !== RequestType.GetInvites) {
        throw new Error(`unexpected request ${request.type}`);
      }
      if (state.error) throw state.error;
      return state.answer;
    },
  } as Mediator;

  return { mediator, state, requests };
}
