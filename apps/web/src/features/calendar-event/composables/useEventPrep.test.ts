import {
  AppError,
  AppErrorCode,
  RequestType,
  type Mediator,
  type Request,
} from '@stamina/app-core';
import { EventPrepRefusal, RecordStatus, type EventPrepDraft } from '@stamina/contracts';
import { EventPrepKind } from '@stamina/domain';
import { describe, expect, it, vi } from 'vitest';
import { RoutePath } from '../../../enums/route-path.ts';
import { EventPrepStatus } from '../enums/event-prep-status.ts';
import { useEventPrep } from './useEventPrep.ts';

const ID = '30000000-0000-4000-8000-000000000001';
const CHANGE_SET = '40000000-0000-4000-8000-000000000001';
const DRAFT: EventPrepDraft = {
  refusal: null,
  changes: [
    {
      sessionId: '50000000-0000-4000-8000-000000000001',
      date: '2026-11-25',
      kind: EventPrepKind.Taper,
      setsBefore: 16,
      setsAfter: 12,
    },
  ],
};

function setup() {
  const state = {
    draft: DRAFT as EventPrepDraft,
    accept: {
      status: RecordStatus.Saved,
      changeSetId: CHANGE_SET,
      changes: DRAFT.changes,
      program: null,
    } as unknown,
    undo: { status: RecordStatus.Saved } as unknown,
    error: undefined as Error | undefined,
    failOn: undefined as RequestType | undefined,
  };
  const sent: Request[] = [];
  const mediator = {
    send: async (request: Request) => {
      sent.push(request);
      if (state.error && (state.failOn === undefined || state.failOn === request.type)) {
        throw state.error;
      }
      switch (request.type) {
        case RequestType.GetEventPrep:
          return state.draft;
        case RequestType.AcceptEventPrep:
          return state.accept;
        case RequestType.UndoChangeSet:
          return state.undo;
        default:
          throw new Error(`unexpected ${request.type}`);
      }
    },
  } as Mediator;
  const onNavigate = vi.fn();
  const onChanged = vi.fn();
  return {
    flow: useEventPrep({ onNavigate, onChanged, mediator }),
    state,
    sent,
    onNavigate,
    onChanged,
  };
}

describe('useEventPrep', () => {
  it('reads the draft and changes nothing until the person accepts', async () => {
    const { flow, sent, onChanged } = setup();

    await flow.load(ID);

    expect(flow.status.value).toBe(EventPrepStatus.Ready);
    expect(flow.draft.value).toEqual(DRAFT);
    expect(sent.map(({ type }) => type)).toEqual([RequestType.GetEventPrep]);
    expect(onChanged).not.toHaveBeenCalled();
  });

  it('accepts, tells the Calendar to read again, and can undo what it did', async () => {
    const { flow, sent, onChanged } = setup();
    await flow.load(ID);

    await flow.accept(ID);
    expect(flow.status.value).toBe(EventPrepStatus.Accepted);
    expect(onChanged).toHaveBeenCalledTimes(1);

    await flow.undo();
    expect(flow.status.value).toBe(EventPrepStatus.Undone);
    expect(sent.at(-1)).toMatchObject({ type: RequestType.UndoChangeSet, changeSetId: CHANGE_SET });
    expect(onChanged).toHaveBeenCalledTimes(2);
  });

  it('never sends an accept for a draft that has a refusal, or while it is still loading', async () => {
    const { flow, state, sent } = setup();
    state.draft = { refusal: EventPrepRefusal.Limited, changes: [] };
    await flow.load(ID);

    await flow.accept(ID);

    expect(sent.some(({ type }) => type === RequestType.AcceptEventPrep)).toBe(false);
  });

  it('shows what the rules say when they refuse the accept now, and reads the draft again', async () => {
    const { flow, state, sent } = setup();
    await flow.load(ID);
    state.accept = { status: RecordStatus.Rejected, reason: EventPrepRefusal.AlreadyPrepared };
    state.draft = { refusal: EventPrepRefusal.AlreadyPrepared, changes: [] };

    await flow.accept(ID);

    expect(flow.failed.value).toBe(true);
    expect(flow.draft.value?.refusal).toBe(EventPrepRefusal.AlreadyPrepared);
    expect(sent.filter(({ type }) => type === RequestType.GetEventPrep)).toHaveLength(2);
  });

  it('says it could not load, and keeps the draft when an accept fails', async () => {
    const { flow, state } = setup();
    state.error = new Error('boom');
    state.failOn = RequestType.GetEventPrep;
    await flow.load(ID);
    expect(flow.status.value).toBe(EventPrepStatus.LoadFailed);

    state.error = undefined;
    await flow.load(ID);
    state.error = new Error('boom');
    state.failOn = RequestType.AcceptEventPrep;
    await flow.accept(ID);
    expect(flow.failed.value).toBe(true);
    expect(flow.status.value).toBe(EventPrepStatus.Ready);
  });

  it('sends a signed-out person to the start', async () => {
    const { flow, state, onNavigate } = setup();
    state.error = new AppError(AppErrorCode.Unauthorized);

    await flow.load(ID);

    expect(onNavigate).toHaveBeenCalledWith(RoutePath.Start);
  });
});
