import { AppError, AppErrorCode, type Mediator, type Request } from '@stamina/app-core';
import {
  AdviceQuestion,
  AdviceStatus,
  AdviceTopicKind,
  AdviceUnavailableReason,
  type AdviceResult,
} from '@stamina/contracts';
import { AdviceSheetStatus } from '@stamina/ui-advice-sheet';
import { describe, expect, it, vi } from 'vitest';
import { RoutePath } from '../../../enums/route-path.ts';
import { AdviceMessageKey } from '../enums/advice-message-key.ts';
import { useAdvice } from './useAdvice.ts';

const TOPIC = { kind: AdviceTopicKind.Plan } as const;

/** A mediator whose answers the test releases itself, one at a time, in any order. */
function setup() {
  const pending: { resolve: (result: AdviceResult) => void; reject: (error: unknown) => void }[] =
    [];
  const sent: Request[] = [];
  const mediator = {
    send: (request: Request) => {
      sent.push(request);
      return new Promise<unknown>((resolve, reject) => pending.push({ resolve, reject }));
    },
  } as Mediator;
  const onNavigate = vi.fn();
  const flow = useAdvice({ onNavigate, mediator });
  return { flow, pending, sent, onNavigate };
}

const ok = (text: string): AdviceResult => ({ status: AdviceStatus.Ok, text });

describe('useAdvice', () => {
  it('waits, then shows the answer to the question asked', async () => {
    const { flow, pending, sent } = setup();

    const asking = flow.ask(TOPIC, AdviceQuestion.WhyPlan);
    expect(flow.status.value).toBe(AdviceSheetStatus.Loading);
    expect(flow.asked.value).toBe(AdviceQuestion.WhyPlan);
    pending[0]!.resolve(ok('Steady work.'));
    await asking;

    expect(flow.status.value).toBe(AdviceSheetStatus.Answered);
    expect(flow.answer.value).toBe('Steady work.');
    expect(sent[0]).toMatchObject({ advice: { topic: TOPIC, question: AdviceQuestion.WhyPlan } });
  });

  it('keeps the suggestion an answer came with, and drops it on reset or the next question', async () => {
    const { flow, pending } = setup();
    const SUGGESTION = '9a1f3c50-1d5b-4a8e-8f4a-2f1e6b7c8d90';

    const asking = flow.ask(
      { kind: AdviceTopicKind.Day, date: '2026-11-07' },
      AdviceQuestion.WhyDay,
    );
    pending[0]!.resolve({ status: AdviceStatus.Ok, text: 'Heavy day.', suggestionId: SUGGESTION });
    await asking;
    expect(flow.suggestionId.value).toBe(SUGGESTION);

    flow.reset();
    expect(flow.suggestionId.value).toBeUndefined();

    const next = flow.ask(TOPIC, AdviceQuestion.WhyPlan);
    pending[1]!.resolve(ok('Steady work.'));
    await next;
    expect(flow.suggestionId.value).toBeUndefined();
  });

  it.each([
    [AdviceUnavailableReason.NotAvailable, AdviceMessageKey.NotAvailable],
    [AdviceUnavailableReason.Capped, AdviceMessageKey.Capped],
    [AdviceUnavailableReason.Failed, AdviceMessageKey.Failed],
  ])('says why there is no answer for %s', async (reason, key) => {
    const { flow, pending } = setup();
    const asking = flow.ask(TOPIC, AdviceQuestion.WhyPlan);
    pending[0]!.resolve({ status: AdviceStatus.Unavailable, reason });
    await asking;

    expect(flow.status.value).toBe(AdviceSheetStatus.Unavailable);
    expect(flow.messageKey.value).toBe(key);
  });

  it('says it is offline, and says it failed for anything else', async () => {
    const { flow, pending } = setup();
    const offline = flow.ask(TOPIC, AdviceQuestion.WhyPlan);
    pending[0]!.reject(new AppError(AppErrorCode.Offline));
    await offline;
    expect(flow.messageKey.value).toBe(AdviceMessageKey.Offline);

    const broken = flow.ask(TOPIC, AdviceQuestion.WhyPlan);
    pending[1]!.reject(new Error('boom'));
    await broken;
    expect(flow.messageKey.value).toBe(AdviceMessageKey.Failed);
    expect(flow.status.value).toBe(AdviceSheetStatus.Unavailable);
  });

  it('goes to the start screen when the session has ended', async () => {
    const { flow, pending, onNavigate } = setup();
    const asking = flow.ask(TOPIC, AdviceQuestion.WhyPlan);
    pending[0]!.reject(new AppError(AppErrorCode.Unauthorized));
    await asking;

    expect(onNavigate).toHaveBeenCalledWith(RoutePath.Start);
  });

  it('goes back to the questions on reset, and a late answer never lands on the next question', async () => {
    const { flow, pending } = setup();
    const first = flow.ask(TOPIC, AdviceQuestion.WhyPlan);
    flow.reset();
    expect(flow.status.value).toBe(AdviceSheetStatus.Idle);
    expect(flow.asked.value).toBeUndefined();

    const second = flow.ask(TOPIC, AdviceQuestion.WhyPlan);
    pending[0]!.resolve(ok('The first answer, late.'));
    await first;
    expect(flow.status.value).toBe(AdviceSheetStatus.Loading);
    expect(flow.answer.value).toBeUndefined();

    pending[1]!.resolve(ok('The second.'));
    await second;
    expect(flow.answer.value).toBe('The second.');
  });
});
