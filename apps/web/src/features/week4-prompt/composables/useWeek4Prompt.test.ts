import { AppError, AppErrorCode, RequestType } from '@stamina/app-core';
import { describe, expect, it } from 'vitest';
import { RoutePath } from '../../../enums/route-path.ts';
import { PayAnswer } from '../enums/pay-answer.ts';
import { Week4MessageKey } from '../enums/week4-message-key.ts';
import { Week4Status } from '../enums/week4-status.ts';
import { setupWeek4Prompt } from '../testing/setup-week4-prompt.ts';

async function asking() {
  const setup = setupWeek4Prompt();
  await setup.flow.load();
  return setup;
}

describe('loading', () => {
  it('shows the questions when the prompt is due', async () => {
    const { flow } = await asking();

    expect(flow.status.value).toBe(Week4Status.Asking);
    expect(flow.asking.value).toBe(true);
  });

  it('shows nothing when it is not due', async () => {
    const setup = setupWeek4Prompt();
    setup.state.due = false;

    await setup.flow.load();

    expect(setup.flow.status.value).toBe(Week4Status.Hidden);
    expect(setup.flow.asking.value).toBe(false);
  });

  it('shows nothing when the prompt cannot be read', async () => {
    const setup = setupWeek4Prompt();
    setup.state.errors.set(RequestType.GetFeedbackPrompt, new AppError(AppErrorCode.Unknown));

    await setup.flow.load();

    expect(setup.flow.status.value).toBe(Week4Status.Hidden);
    expect(setup.onNavigate).not.toHaveBeenCalled();
  });

  it('sends the person to sign in when the session ended', async () => {
    const setup = setupWeek4Prompt();
    setup.state.errors.set(RequestType.GetFeedbackPrompt, new AppError(AppErrorCode.Unauthorized));

    await setup.flow.load();

    expect(setup.onNavigate).toHaveBeenCalledWith(RoutePath.Start);
  });
});

describe('answering', () => {
  it('needs both a yes or no and a score; a score of 0 counts', async () => {
    const { flow } = await asking();
    expect(flow.canSend.value).toBe(false);

    flow.pay.value = PayAnswer.No;
    expect(flow.canSend.value).toBe(false);
    flow.nps.value = 0;
    expect(flow.canSend.value).toBe(true);
  });

  it('sends the answer once, with the optional note, and thanks the person', async () => {
    const { flow, answers } = await asking();
    flow.pay.value = PayAnswer.Yes;
    flow.nps.value = 9;
    flow.note.value = ' Great for padel. ';

    await flow.send();

    expect(answers).toEqual([
      {
        id: '10000000-0000-4000-8000-000000000001',
        wouldPay: true,
        nps: 9,
        message: 'Great for padel.',
      },
    ]);
    expect(flow.status.value).toBe(Week4Status.Answered);
    expect(flow.answered.value).toBe(true);
    expect(flow.visible.value).toBe(true);
  });

  it('does nothing while a question is unanswered', async () => {
    const { flow, answers } = await asking();
    flow.pay.value = PayAnswer.Yes;

    await flow.send();

    expect(answers).toEqual([]);
    expect(flow.status.value).toBe(Week4Status.Asking);
  });

  it('keeps the answers and the id after a failed send, and says when it is the connection', async () => {
    const { flow, state, answers } = await asking();
    flow.pay.value = PayAnswer.Yes;
    flow.nps.value = 7;
    state.errors.set(RequestType.AnswerWeek4, new AppError(AppErrorCode.Offline));

    await flow.send();

    expect(flow.status.value).toBe(Week4Status.Failed);
    expect(flow.asking.value).toBe(true);
    expect(flow.errorKey.value).toBe(Week4MessageKey.Offline);

    state.errors.clear();
    await flow.send();

    expect(answers[0]!.id).toBe('10000000-0000-4000-8000-000000000001');
    expect(flow.status.value).toBe(Week4Status.Answered);
    expect(flow.errorKey.value).toBeUndefined();
  });

  it('shows the general message for another failure', async () => {
    const { flow, state } = await asking();
    flow.pay.value = PayAnswer.Yes;
    flow.nps.value = 7;
    state.errors.set(RequestType.AnswerWeek4, new AppError(AppErrorCode.Unknown));

    await flow.send();

    expect(flow.errorKey.value).toBe(Week4MessageKey.Failed);
  });

  it('sends the person to sign in when the session ended', async () => {
    const { flow, state, onNavigate } = await asking();
    flow.pay.value = PayAnswer.Yes;
    flow.nps.value = 7;
    state.errors.set(RequestType.AnswerWeek4, new AppError(AppErrorCode.Unauthorized));

    await flow.send();

    expect(onNavigate).toHaveBeenCalledWith(RoutePath.Start);
  });
});

describe('picking', () => {
  it('takes the pay and score chips and clears them when the group is cleared', async () => {
    const { flow } = await asking();

    flow.pickPay(PayAnswer.Yes);
    flow.pickNps(0);
    expect(flow.pay.value).toBe(PayAnswer.Yes);
    expect(flow.nps.value).toBe(0);

    flow.pickPay(null);
    flow.pickNps(null);
    expect(flow.pay.value).toBeUndefined();
    expect(flow.nps.value).toBeUndefined();
  });

  it('ignores a value that is not one of the chips', async () => {
    const { flow } = await asking();

    flow.pickPay('maybe');
    flow.pickNps(11);

    expect(flow.pay.value).toBeUndefined();
    expect(flow.nps.value).toBeUndefined();
  });
});

describe('not now', () => {
  it('hides the card for this visit and asks the server again on the next load', async () => {
    const { flow, state } = await asking();

    flow.dismiss();

    expect(flow.status.value).toBe(Week4Status.Hidden);
    expect(state.due).toBe(true);
    await flow.load();
    expect(flow.status.value).toBe(Week4Status.Asking);
  });

  it('does not hide the card while the answer is on its way', async () => {
    const { flow } = await asking();
    flow.pay.value = PayAnswer.Yes;
    flow.nps.value = 7;

    const sending = flow.send();
    flow.dismiss();
    await sending;

    expect(flow.status.value).toBe(Week4Status.Answered);
  });
});
