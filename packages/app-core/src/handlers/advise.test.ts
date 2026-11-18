import { AdviceQuestion, AdviceStatus, AdviceTopicKind } from '@stamina/contracts';
import { describe, expect, it } from 'vitest';
import { FAKE_ADVICE_TEXT } from '../config.ts';
import { createServices } from '../create-services.ts';
import { ServicesMode } from '../enums/services-mode.ts';
import { AppErrorCode, advise } from '../index.ts';
import { signedUp } from '../testing/signed-up.ts';

async function setup() {
  const network = { online: true };
  const base = createServices({ mode: ServicesMode.Test });
  const ready = await signedUp(undefined, {
    api: base.api,
    auth: base.auth,
    network: { isOnline: () => network.online },
  });
  return { ...ready, network };
}

const plan = { topic: { kind: AdviceTopicKind.Plan }, question: AdviceQuestion.WhyPlan } as const;

describe('Advice through the mediator', () => {
  it('answers a ready-made question with text', async () => {
    const { mediator } = await setup();

    const answer = await mediator.send(advise(plan));

    expect(answer).toEqual({
      status: AdviceStatus.Ok,
      text: `${FAKE_ADVICE_TEXT} (${AdviceQuestion.WhyPlan})`,
    });
  });

  it('refuses a question the topic does not offer before anything is sent', async () => {
    const { mediator } = await setup();

    await expect(
      mediator.send(
        advise({ topic: { kind: AdviceTopicKind.Plan }, question: AdviceQuestion.HowToDo }),
      ),
    ).rejects.toMatchObject({ code: AppErrorCode.ValidationFailed });
  });

  it('is online only: offline it rejects and keeps nothing', async () => {
    const { mediator, network } = await setup();
    network.online = false;

    await expect(mediator.send(advise(plan))).rejects.toMatchObject({
      code: AppErrorCode.Offline,
    });
  });
});
