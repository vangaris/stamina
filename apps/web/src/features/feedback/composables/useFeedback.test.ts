import { AppError, AppErrorCode } from '@stamina/app-core';
import { describe, expect, it } from 'vitest';
import { RoutePath } from '../../../enums/route-path.ts';
import { FeedbackMessageKey } from '../enums/feedback-message-key.ts';
import { FeedbackStatus } from '../enums/feedback-status.ts';
import { QUEUED } from '../testing/create-mock-mediator.ts';
import { setupFeedback } from '../testing/setup-feedback.ts';

describe('writing', () => {
  it('cannot send nothing, or only spaces', async () => {
    const { flow, sent } = setupFeedback();

    expect(flow.canSend.value).toBe(false);
    flow.message.value = '  \n ';
    expect(flow.canSend.value).toBe(false);
    await flow.send();

    expect(sent).toEqual([]);
    expect(flow.status.value).toBe(FeedbackStatus.Idle);
  });
});

describe('sending', () => {
  it('sends the trimmed note with a new id, says thanks and empties the box', async () => {
    const { flow, sent } = setupFeedback();
    flow.message.value = '  Add a rest timer.  ';

    await flow.send();

    expect(sent).toEqual([
      { id: '10000000-0000-4000-8000-000000000001', message: 'Add a rest timer.' },
    ]);
    expect(flow.status.value).toBe(FeedbackStatus.Sent);
    expect(flow.messageKey.value).toBe(FeedbackMessageKey.Sent);
    expect(flow.done.value).toBe(true);
    expect(flow.message.value).toBe('');
  });

  it('reports a note that waits for a connection as saved on the phone', async () => {
    const { flow, state } = setupFeedback();
    state.outcome = QUEUED;
    flow.message.value = 'Hello';

    await flow.send();

    expect(flow.status.value).toBe(FeedbackStatus.Queued);
    expect(flow.messageKey.value).toBe(FeedbackMessageKey.Queued);
    expect(flow.done.value).toBe(true);
  });

  it('ignores a second tap while the first is on its way', async () => {
    const { flow, sent } = setupFeedback();
    flow.message.value = 'Hello';

    await Promise.all([flow.send(), flow.send()]);

    expect(sent).toHaveLength(1);
  });

  it('keeps the text and the id after a failed send, and a retry reuses the id', async () => {
    const { flow, state, sent } = setupFeedback();
    state.outcome = new AppError(AppErrorCode.Unknown);
    flow.message.value = 'Hello';
    await flow.send();

    expect(flow.status.value).toBe(FeedbackStatus.Failed);
    expect(flow.messageKey.value).toBe(FeedbackMessageKey.Failed);
    expect(flow.message.value).toBe('Hello');

    state.outcome = undefined;
    await flow.send();

    expect(sent.map(({ id }) => id)).toEqual([sent[0]!.id, sent[0]!.id]);
    expect(flow.status.value).toBe(FeedbackStatus.Sent);
  });

  it('gives a changed text a new id after a failed send', async () => {
    const { flow, state, sent } = setupFeedback();
    state.outcome = new AppError(AppErrorCode.Unknown);
    flow.message.value = 'Hello';
    await flow.send();
    state.outcome = undefined;
    flow.message.value = 'Hello again';

    await flow.send();

    expect(sent[1]!.id).not.toBe(sent[0]!.id);
    expect(sent[1]!.message).toBe('Hello again');
  });

  it('sends the person to sign in when the session ended', async () => {
    const { flow, state, onNavigate } = setupFeedback();
    state.outcome = new AppError(AppErrorCode.Unauthorized);
    flow.message.value = 'Hello';

    await flow.send();

    expect(onNavigate).toHaveBeenCalledWith(RoutePath.Start);
    expect(flow.status.value).toBe(FeedbackStatus.Failed);
  });
});

describe('reopening', () => {
  it('starts a fresh note after one was sent', async () => {
    const { flow } = setupFeedback();
    flow.message.value = 'Hello';
    await flow.send();

    flow.reset();

    expect(flow.status.value).toBe(FeedbackStatus.Idle);
    expect(flow.done.value).toBe(false);
  });

  it('keeps a failed note for another try', async () => {
    const { flow, state } = setupFeedback();
    state.outcome = new AppError(AppErrorCode.Unknown);
    flow.message.value = 'Hello';
    await flow.send();

    flow.reset();

    expect(flow.status.value).toBe(FeedbackStatus.Failed);
    expect(flow.message.value).toBe('Hello');
  });
});
