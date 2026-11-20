import {
  QUEUED_RESULT,
  RequestType,
  type AcceptAdaptationRequest,
  type DeclineAdaptationRequest,
  type Mediator,
  type Queued,
  type Request,
  type UndoChangeSetRequest,
} from '@stamina/app-core';
import {
  AdaptationRejection,
  ChangeSetRejection,
  RecordStatus,
  type UndoChangeSetResult,
  type AcceptAdaptationResult,
  type Adaptation,
  type DeclineAdaptationResult,
} from '@stamina/contracts';
import { AdaptationStatus } from '@stamina/domain';

export { QUEUED_RESULT as QUEUED };

/** The id of the Change set a mock accept makes. */
export const CHANGE_SET_ID = '30000000-0000-4000-8000-000000000001';

export const UNDONE: UndoChangeSetResult = {
  status: RecordStatus.Saved,
  recorded: true,
  changeSet: {
    id: CHANGE_SET_ID,
    trigger: 'poor-checkin' as never,
    scope: 'day' as never,
    createdAt: '2026-11-05T10:00:00.000Z',
    undoableUntil: '2026-11-07T10:00:00.000Z',
    undone: true,
  },
  program: null,
};

export const refusedUndo = (reason: ChangeSetRejection): UndoChangeSetResult => ({
  status: RecordStatus.Rejected,
  reason,
  program: null,
});

/** What the mock answers to the next accept: a result, or an error to reject with. */
export type MockAcceptOutcome = AcceptAdaptationResult | Queued | Error;
export type MockDeclineOutcome = DeclineAdaptationResult | Queued | Error;

export const STALE: AcceptAdaptationResult = {
  status: RecordStatus.Rejected,
  reason: AdaptationRejection.Stale,
  program: null,
};

export const ALREADY_DECIDED: AcceptAdaptationResult = {
  status: RecordStatus.Rejected,
  reason: AdaptationRejection.AlreadyDecided,
  program: null,
};

function decided(adaptation: Adaptation, status: AdaptationStatus): Adaptation {
  return { ...adaptation, status, decidedAt: '2026-11-05T10:00:00.000Z' };
}

/**
 * A mediator that answers the suggestion requests from what the test sets, drops a decided card
 * from the list the way the app does, and records what was sent.
 */
export function createMockMediator() {
  const state = {
    /** The pending list the next read answers with. */
    adaptations: [] as Adaptation[],
    listError: undefined as Error | undefined,
    /** Undefined: answer `Saved`. */
    acceptOutcome: undefined as MockAcceptOutcome | undefined,
    declineOutcome: undefined as MockDeclineOutcome | undefined,
    /** Undefined: answer `UNDONE`. */
    undoOutcome: undefined as UndoChangeSetResult | Error | undefined,
  };
  const requests: Request[] = [];
  const accepted: Adaptation[] = [];
  const declined: string[] = [];
  const undone: string[] = [];

  function drop(id: string) {
    state.adaptations = state.adaptations.filter((adaptation) => adaptation.id !== id);
  }

  async function answer(request: Request): Promise<unknown> {
    switch (request.type) {
      case RequestType.GetAdaptations:
        if (state.listError) throw state.listError;
        return [...state.adaptations];
      case RequestType.GetProgram:
        return null;
      case RequestType.AcceptAdaptation: {
        const { adaptation } = request as AcceptAdaptationRequest;
        accepted.push(adaptation);
        drop(adaptation.id);
        if (state.acceptOutcome instanceof Error) throw state.acceptOutcome;
        // The composable never reads the Program a `Saved` answer carries.
        return (
          state.acceptOutcome ??
          ({
            status: RecordStatus.Saved,
            recorded: true,
            adaptation: decided(adaptation, AdaptationStatus.Accepted),
            program: null,
            changeSetId: CHANGE_SET_ID,
          } as unknown as AcceptAdaptationResult)
        );
      }
      case RequestType.DeclineAdaptation: {
        const { adaptationId } = request as DeclineAdaptationRequest;
        declined.push(adaptationId);
        const adaptation = state.adaptations.find(({ id }) => id === adaptationId);
        drop(adaptationId);
        if (state.declineOutcome instanceof Error) throw state.declineOutcome;
        if (state.declineOutcome) return state.declineOutcome;
        if (!adaptation) throw new Error(`unknown adaptation ${adaptationId}`);
        return {
          status: RecordStatus.Saved,
          recorded: true,
          adaptation: decided(adaptation, AdaptationStatus.Declined),
        } satisfies DeclineAdaptationResult;
      }
      case RequestType.UndoChangeSet: {
        undone.push((request as UndoChangeSetRequest).changeSetId);
        if (state.undoOutcome instanceof Error) throw state.undoOutcome;
        return state.undoOutcome ?? UNDONE;
      }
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

  return { mediator, state, requests, accepted, declined, undone };
}
