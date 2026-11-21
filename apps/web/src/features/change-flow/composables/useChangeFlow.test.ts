import {
  AppError,
  AppErrorCode,
  RequestType,
  type Mediator,
  type Request,
} from '@stamina/app-core';
import type { ChangeOptionView } from '@stamina/contracts';
import { AdaptationChangeKind, ChangeScope, IdeaOutcome } from '@stamina/domain';
import { describe, expect, it, vi } from 'vitest';
import { RoutePath } from '../../../enums/route-path.ts';
import { ChangeFlowStatus } from '../enums/change-flow-status.ts';
import { IdeaNotice } from '../enums/idea-notice.ts';
import { useChangeFlow } from './useChangeFlow.ts';

const SESSION = '3f0c2a52-4b6e-4f0a-9d8e-0a6f4c1d2b11';
const ID = '9a1f3c50-1d5b-4a8e-8f4a-2f1e6b7c8d90';
const RECOVERY: ChangeOptionView = {
  id: 'recovery',
  scope: ChangeScope.Day,
  change: { kind: AdaptationChangeKind.SwapToRecovery, sessionId: SESSION },
};
const MOVE: ChangeOptionView = {
  id: 'move:2026-11-06',
  scope: ChangeScope.Week,
  change: {
    kind: AdaptationChangeKind.MoveSession,
    sessionId: SESSION,
    from: '2026-11-05',
    to: '2026-11-06',
  },
};

function setup(optionsOffered: ChangeOptionView[] = [RECOVERY, MOVE]) {
  const state = {
    options: optionsOffered,
    optionsError: undefined as Error | undefined,
    idea: { outcome: IdeaOutcome.PickOne } as { outcome: IdeaOutcome; optionId?: string },
    ideaError: undefined as Error | undefined,
  };
  const sent: Request[] = [];
  const mediator = {
    send: async (request: Request) => {
      sent.push(request);
      switch (request.type) {
        case RequestType.GetChangeOptions:
          if (state.optionsError) throw state.optionsError;
          return { options: state.options };
        case RequestType.InterpretIdea:
          if (state.ideaError) throw state.ideaError;
          return state.idea;
        default:
          throw new Error(`unexpected ${request.type}`);
      }
    },
  } as Mediator;
  const onNavigate = vi.fn();
  const flow = useChangeFlow({ adaptationId: () => ID, onNavigate, mediator });
  return { flow, state, sent, onNavigate };
}

describe('useChangeFlow', () => {
  it('asks how far the change should reach when two scopes are on offer', async () => {
    const { flow } = setup();
    await flow.load();

    expect(flow.status.value).toBe(ChangeFlowStatus.Ready);
    expect(flow.scopes.value).toEqual([ChangeScope.Day, ChangeScope.Week]);
    expect(flow.scope.value).toBeUndefined();
    expect(flow.visible.value).toEqual([]);

    flow.chooseScope(ChangeScope.Day);
    expect(flow.visible.value).toEqual([RECOVERY]);
    flow.chooseScope(ChangeScope.Week);
    expect(flow.visible.value).toEqual([RECOVERY, MOVE]);
  });

  it('still asks about the scope when only one is on offer, and says when nothing is offered', async () => {
    const one = setup([RECOVERY]);
    await one.flow.load();
    expect(one.flow.scopes.value).toEqual([ChangeScope.Day]);
    expect(one.flow.scope.value).toBeUndefined();

    const none = setup([]);
    await none.flow.load();
    expect(none.flow.status.value).toBe(ChangeFlowStatus.NoOptions);
  });

  it('drops a selected Option that the narrower scope does not hold', async () => {
    const { flow } = setup();
    await flow.load();
    flow.chooseScope(ChangeScope.Week);
    flow.select(MOVE.id);

    flow.chooseScope(ChangeScope.Day);

    expect(flow.selectedId.value).toBeUndefined();
  });

  it('selects the Option a typed idea means and widens the scope to hold it', async () => {
    const { flow, state } = setup();
    await flow.load();
    flow.chooseScope(ChangeScope.Day);
    state.idea = { outcome: IdeaOutcome.Option, optionId: MOVE.id };
    flow.text.value = 'friday instead';

    expect(await flow.submitIdea()).toBe(IdeaOutcome.Option);

    expect(flow.scope.value).toBe(ChangeScope.Week);
    expect(flow.selected.value).toEqual(MOVE);
    expect(flow.text.value).toBe('');
  });

  it('tells the person to pick one, or gives the safe reply, and selects nothing', async () => {
    const { flow, state } = setup();
    await flow.load();
    flow.chooseScope(ChangeScope.Day);
    flow.text.value = 'whatever';

    await flow.submitIdea();
    expect(flow.notice.value).toBe(IdeaNotice.PickOne);

    state.idea = { outcome: IdeaOutcome.Safe };
    flow.text.value = 'my knee hurts';
    await flow.submitIdea();
    expect(flow.notice.value).toBe(IdeaNotice.Safe);
    expect(flow.selectedId.value).toBeUndefined();
  });

  it('returns "keep" so the plan stays as it is, and sends nothing for an empty idea', async () => {
    const { flow, state, sent } = setup();
    await flow.load();
    state.idea = { outcome: IdeaOutcome.Keep };
    flow.text.value = '   ';
    expect(await flow.submitIdea()).toBeUndefined();
    expect(sent.some(({ type }) => type === RequestType.InterpretIdea)).toBe(false);

    flow.text.value = 'keep it';
    expect(await flow.submitIdea()).toBe(IdeaOutcome.Keep);
  });

  it('names an offline idea and any other failure, and leaves a signed-out person at the start', async () => {
    const { flow, state, onNavigate } = setup();
    await flow.load();
    flow.text.value = 'lighter';

    state.ideaError = new AppError(AppErrorCode.Offline);
    await flow.submitIdea();
    expect(flow.notice.value).toBe(IdeaNotice.Offline);

    state.ideaError = new Error('boom');
    await flow.submitIdea();
    expect(flow.notice.value).toBe(IdeaNotice.Failed);

    state.ideaError = new AppError(AppErrorCode.Unauthorized);
    await flow.submitIdea();
    expect(onNavigate).toHaveBeenCalledWith(RoutePath.Start);
  });

  it('shows a failed read, and reads again', async () => {
    const { flow, state } = setup();
    state.optionsError = new Error('boom');
    await flow.load();
    expect(flow.status.value).toBe(ChangeFlowStatus.Failed);

    state.optionsError = undefined;
    await flow.load();
    expect(flow.status.value).toBe(ChangeFlowStatus.Ready);
  });
});
