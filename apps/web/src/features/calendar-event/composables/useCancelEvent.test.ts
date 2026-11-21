import {
  AppError,
  AppErrorCode,
  RequestType,
  type Mediator,
  type Request,
} from '@stamina/app-core';
import { describe, expect, it, vi } from 'vitest';
import { RoutePath } from '../../../enums/route-path.ts';
import { EventMessageKey } from '../enums/event-message-key.ts';
import { useCancelEvent } from './useCancelEvent.ts';

const ID = '30000000-0000-4000-8000-000000000001';

function setup(error?: Error) {
  const sent: Request[] = [];
  const mediator = {
    send: async (request: Request) => {
      sent.push(request);
      if (error) throw error;
      return { recorded: true };
    },
  } as Mediator;
  const onNavigate = vi.fn();
  const onChanged = vi.fn();
  return { flow: useCancelEvent({ onNavigate, onChanged, mediator }), sent, onNavigate, onChanged };
}

describe('useCancelEvent', () => {
  it('cancels the Event and asks the Calendar to read again', async () => {
    const { flow, sent, onChanged } = setup();

    await flow.cancel(ID);

    expect(sent).toEqual([
      expect.objectContaining({ type: RequestType.CancelEvent, activityId: ID }),
    ]);
    expect(onChanged).toHaveBeenCalledOnce();
    expect(flow.busyId.value).toBeUndefined();
  });

  it('says it could not cancel, and leaves the Calendar as it is', async () => {
    const { flow, onChanged } = setup(new Error('boom'));

    await flow.cancel(ID);

    expect(flow.messageKey.value).toBe(EventMessageKey.CancelFailed);
    expect(onChanged).not.toHaveBeenCalled();
  });

  it('sends a signed-out person to the start', async () => {
    const { flow, onNavigate } = setup(new AppError(AppErrorCode.Unauthorized));

    await flow.cancel(ID);

    expect(onNavigate).toHaveBeenCalledWith(RoutePath.Start);
  });
});
