import { AdviceStatus, AdviceUnavailableReason, type AdviceResult } from '@stamina/contracts';
import { AiCallStatus, AiPurpose, type AiGateway } from '../ai/index.ts';
import { adviceAnswerSchema } from './advice-answer-schema.ts';
import { buildAdvicePrompt } from './build-advice-prompt.ts';
import { ADVICE_MAX_ATTEMPTS } from './config.ts';
import { findAdviceProblem } from './find-advice-problem.ts';
import type { AdviceContext } from './types.ts';

const unavailable = (reason: AdviceUnavailableReason): AdviceResult => ({
  status: AdviceStatus.Unavailable,
  reason,
});

/**
 * Asks the model one ready-made question and answers with its text, or says why there is none;
 * it never throws for a provider or check failure. An answer is accepted only when it passes
 * `findAdviceProblem` (no never-advise term, no number, Greek letters for a Greek-language
 * person). A failed call or a refused answer is `Failed` (one attempt only, to spare the shared daily calls). No provider switched on (Phase A) is `NotAvailable`; the person's daily calls used or
 * the month's budget spent is `Capped`. Every call that reached the provider is logged by the
 * gateway. The question and the answer are not stored.
 */
export async function askAdvice(
  gateway: AiGateway,
  userId: string,
  context: AdviceContext,
): Promise<AdviceResult> {
  const prompt = buildAdvicePrompt(context);
  for (let attempt = 0; attempt < ADVICE_MAX_ATTEMPTS; attempt += 1) {
    const result = await gateway.run({
      userId,
      request: { purpose: AiPurpose.Advice, prompt, schema: adviceAnswerSchema },
      check: ({ answer }) => findAdviceProblem(answer, context.locale),
    });
    switch (result.status) {
      case AiCallStatus.Accepted:
        return { status: AdviceStatus.Ok, text: result.object.answer };
      case AiCallStatus.Unavailable:
        return unavailable(AdviceUnavailableReason.NotAvailable);
      case AiCallStatus.UserCapReached:
      case AiCallStatus.KillSwitch:
        return unavailable(AdviceUnavailableReason.Capped);
      case AiCallStatus.Rejected:
      case AiCallStatus.Failed:
        break;
    }
  }
  return unavailable(AdviceUnavailableReason.Failed);
}
