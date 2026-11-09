import { AppError, AppErrorCode, answerWeek4, getFeedbackPrompt } from '@stamina/app-core';
import { newId } from '@stamina/ids';
import type { ChipGroupValue } from '@stamina/ui-chip-group';
import { computed, ref } from 'vue';
import { useMediator } from '../../../mediator.ts';
import { pickedOne } from '../../onboarding/index.ts';
import { ASKING_STATUSES, NPS_SCORES, PAY_ANSWERS, ROUTE_WHEN_SIGNED_OUT } from '../config.ts';
import type { PayAnswer } from '../enums/pay-answer.ts';
import { Week4MessageKey } from '../enums/week4-message-key.ts';
import { Week4Status } from '../enums/week4-status.ts';
import type { UseWeek4PromptOptions } from '../types.ts';
import { toAnswerWeek4 } from '../utils/to-answer-week4.ts';

/**
 * The week-4 card on Today: asks whether the prompt is due (the server decides, from the person's
 * days 22 to 28) and, when it is, "would you pay" and "how likely to recommend" with an optional
 * note. Sending needs signal and goes once, with an id made here that a retry reuses. "Not now"
 * hides the card for this visit only: the prompt stays due until it is answered. A prompt that
 * cannot be read (no signal, a server error) simply does not show. Nothing is logged or kept here.
 */
export function useWeek4Prompt(options: UseWeek4PromptOptions) {
  const { onNavigate } = options;
  const mediator = options.mediator ?? useMediator();
  const makeId = options.newId ?? newId;

  const status = ref(Week4Status.Loading);
  const pay = ref<PayAnswer | undefined>();
  const nps = ref<number | undefined>();
  const note = ref('');
  const errorKey = ref<Week4MessageKey | undefined>();
  /** Made at the first send and kept, so a retry cannot store a second answer. */
  let attemptId: string | undefined;

  const sending = computed(() => status.value === Week4Status.Sending);
  const asking = computed(() => ASKING_STATUSES.includes(status.value));
  const answered = computed(() => status.value === Week4Status.Answered);
  /** The card shows the questions, or the thank-you after them. */
  const visible = computed(() => asking.value || answered.value);
  const canSend = computed(
    () => !sending.value && pay.value !== undefined && nps.value !== undefined,
  );

  /** What the pay chips handed back; anything but a pay chip clears the answer. */
  function pickPay(model: ChipGroupValue | null | ChipGroupValue[]) {
    pay.value = pickedOne(model, PAY_ANSWERS);
  }

  /** What the score chips handed back; anything but a score clears the answer. */
  function pickNps(model: ChipGroupValue | null | ChipGroupValue[]) {
    nps.value = pickedOne(model, NPS_SCORES);
  }

  async function load() {
    try {
      const { due } = await mediator.send(getFeedbackPrompt());
      status.value = due ? Week4Status.Asking : Week4Status.Hidden;
    } catch (error) {
      status.value = Week4Status.Hidden;
      if (error instanceof AppError && error.code === AppErrorCode.Unauthorized) {
        onNavigate(ROUTE_WHEN_SIGNED_OUT);
      }
    }
  }

  async function send() {
    if (!canSend.value) return;
    attemptId ??= makeId();
    const answer = toAnswerWeek4(attemptId, { pay: pay.value, nps: nps.value, note: note.value });
    if (!answer) return;
    status.value = Week4Status.Sending;
    errorKey.value = undefined;
    try {
      await mediator.send(answerWeek4(answer));
      status.value = Week4Status.Answered;
    } catch (error) {
      status.value = Week4Status.Failed;
      const code = error instanceof AppError ? error.code : undefined;
      errorKey.value =
        code === AppErrorCode.Offline ? Week4MessageKey.Offline : Week4MessageKey.Failed;
      if (code === AppErrorCode.Unauthorized) onNavigate(ROUTE_WHEN_SIGNED_OUT);
    }
  }

  /** "Not now": no card for this visit; the prompt is due again next time. */
  function dismiss() {
    if (!sending.value) status.value = Week4Status.Hidden;
  }

  return {
    status,
    pay,
    nps,
    note,
    errorKey,
    asking,
    answered,
    visible,
    sending,
    canSend,
    pickPay,
    pickNps,
    load,
    send,
    dismiss,
  };
}
