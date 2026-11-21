import { advise, AppError, AppErrorCode } from '@stamina/app-core';
import { AdviceStatus, type AdviceQuestion, type AdviceTopic } from '@stamina/contracts';
import { AdviceSheetStatus } from '@stamina/ui-advice-sheet';
import { ref } from 'vue';
import { useMediator } from '../../../mediator.ts';
import { toMessageKey } from '../../../utils/to-message-key.ts';
import { ADVICE_ERROR_KEYS, MESSAGE_FOR_REASON, ROUTE_WHEN_SIGNED_OUT } from '../config.ts';
import { AdviceMessageKey } from '../enums/advice-message-key.ts';
import type { UseAdviceOptions } from '../types.ts';

/**
 * One Advice conversation: pick a ready-made question, wait, read the answer (or why there is
 * none), ask another. One question and one answer at a time; nothing is kept. Closing or asking
 * another while a question is on its way drops that answer, so a late one never lands on the next
 * question. Nothing about the plan is logged.
 */
export function useAdvice(options: UseAdviceOptions) {
  const mediator = options.mediator ?? useMediator();

  const status = ref(AdviceSheetStatus.Idle);
  const asked = ref<AdviceQuestion | undefined>();
  const answer = ref<string | undefined>();
  /** A pending suggestion about this item the person can change the plan through, when the answer came with one. */
  const suggestionId = ref<string | undefined>();
  const messageKey = ref<AdviceMessageKey>(AdviceMessageKey.Failed);
  /** Counts the questions started or dropped; a result for an older one is ignored. */
  let turn = 0;

  /** Back to the questions, dropping any answer on its way. */
  function reset() {
    turn += 1;
    status.value = AdviceSheetStatus.Idle;
    asked.value = undefined;
    answer.value = undefined;
    suggestionId.value = undefined;
  }

  async function ask(topic: AdviceTopic, question: AdviceQuestion) {
    turn += 1;
    const mine = turn;
    asked.value = question;
    answer.value = undefined;
    suggestionId.value = undefined;
    status.value = AdviceSheetStatus.Loading;
    try {
      const result = await mediator.send(advise({ topic, question }));
      if (mine !== turn) return;
      if (result.status === AdviceStatus.Ok) {
        answer.value = result.text;
        suggestionId.value = result.suggestionId;
        status.value = AdviceSheetStatus.Answered;
        return;
      }
      messageKey.value = MESSAGE_FOR_REASON[result.reason];
    } catch (error) {
      if (mine !== turn) return;
      if (error instanceof AppError && error.code === AppErrorCode.Unauthorized) {
        options.onNavigate(ROUTE_WHEN_SIGNED_OUT);
        return;
      }
      messageKey.value = toMessageKey(error, ADVICE_ERROR_KEYS, AdviceMessageKey.Failed);
    }
    status.value = AdviceSheetStatus.Unavailable;
  }

  return { status, asked, answer, suggestionId, messageKey, ask, reset };
}
