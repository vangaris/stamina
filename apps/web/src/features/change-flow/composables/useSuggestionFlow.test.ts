import {
  AppError,
  AppErrorCode,
  RequestType,
  type Mediator,
  type Request,
} from '@stamina/app-core';
import type { Adaptation } from '@stamina/contracts';
import { describe, expect, it, vi } from 'vitest';
import { RoutePath } from '../../../enums/route-path.ts';
import { makeAdaptation } from '../../adaptation/testing/make-adaptation.ts';
import { useSuggestionFlow } from './useSuggestionFlow.ts';

function setup(pending: Adaptation[] = [], failure?: Error) {
  const sent: Request[] = [];
  const mediator = {
    send: async (request: Request) => {
      sent.push(request);
      if (failure && request.type === RequestType.GetAdaptations) throw failure;
      return request.type === RequestType.GetAdaptations ? pending : {};
    },
  } as Mediator;
  const onNavigate = vi.fn();
  const onChanged = vi.fn();
  return {
    flow: useSuggestionFlow({ onNavigate, onChanged, mediator }),
    sent,
    onNavigate,
    onChanged,
  };
}

describe('useSuggestionFlow', () => {
  it('opens the flow for a suggestion that is still pending, and does nothing for one that is not', async () => {
    const suggestion = makeAdaptation();
    const { flow } = setup([suggestion]);

    await flow.openFor(makeAdaptation().id);
    expect(flow.open.value).toBe(false);

    await flow.openFor(suggestion.id);
    expect(flow.open.value).toBe(true);
    expect(flow.choosing.value).toEqual(suggestion);
  });

  it('accepts the Option the person chose, closes the sheet and reads the plan again', async () => {
    const suggestion = makeAdaptation();
    const { flow, sent, onChanged } = setup([suggestion]);
    await flow.openFor(suggestion.id);

    await flow.choose('recovery');

    expect(flow.open.value).toBe(false);
    expect(sent.at(-1)).toMatchObject({
      type: RequestType.AcceptAdaptation,
      optionId: 'recovery',
    });
    expect(onChanged).toHaveBeenCalledOnce();
  });

  it('declines the suggestion when the person keeps the plan', async () => {
    const suggestion = makeAdaptation();
    const { flow, sent } = setup([suggestion]);
    await flow.openFor(suggestion.id);

    await flow.keep();

    expect(flow.open.value).toBe(false);
    expect(sent.at(-1)).toMatchObject({
      type: RequestType.DeclineAdaptation,
      adaptationId: suggestion.id,
    });
  });

  it('carries on without the flow when suggestions cannot be read, and sends a signed-out person to the start', async () => {
    const quiet = setup([], new Error('boom'));
    await quiet.flow.openFor('x');
    expect(quiet.flow.open.value).toBe(false);

    const out = setup([], new AppError(AppErrorCode.Unauthorized));
    await out.flow.openFor('x');
    expect(out.onNavigate).toHaveBeenCalledWith(RoutePath.Start);
  });
});
