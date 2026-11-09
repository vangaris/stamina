import { AppError, AppErrorCode, isQueued, submitFeedback } from '@stamina/app-core';
import { newId } from '@stamina/ids';
import { computed, ref, watch } from 'vue';
import { useMediator } from '../../../mediator.ts';
import { DONE_STATUSES, MESSAGE_FOR_STATUS, ROUTE_WHEN_SIGNED_OUT } from '../config.ts';
import { FeedbackStatus } from '../enums/feedback-status.ts';
import type { UseFeedbackOptions } from '../types.ts';
import { toSubmitFeedback } from '../utils/to-submit-feedback.ts';

/**
 * The feedback sheet: one free-text note, sent with an id made here (a second tap or a replay
 * cannot make two). Without signal the request is queued and reported as saved on the phone. A
 * failed send keeps the text and its id for the retry; changing the text makes it a different
 * note, so it gets a new id. Nothing the person writes is logged or kept beyond the server's copy.
 */
export function useFeedback(options: UseFeedbackOptions) {
  const { onNavigate } = options;
  const mediator = options.mediator ?? useMediator();
  const makeId = options.newId ?? newId;

  const message = ref('');
  const status = ref(FeedbackStatus.Idle);
  /** Kept across a failed try, so sending it again cannot make a second note. */
  let attemptId: string | undefined;

  const sending = computed(() => status.value === FeedbackStatus.Sending);
  const done = computed(() => DONE_STATUSES.includes(status.value));
  const canSend = computed(() => !sending.value && message.value.trim() !== '');
  const messageKey = computed(() => MESSAGE_FOR_STATUS[status.value]);

  watch(message, () => (attemptId = undefined), { flush: 'sync' });

  async function send() {
    if (!canSend.value) return;
    const id = attemptId ?? makeId();
    const feedback = toSubmitFeedback(id, message.value);
    if (!feedback) return;
    attemptId = id;
    status.value = FeedbackStatus.Sending;
    try {
      const result = await mediator.send(submitFeedback(feedback));
      status.value = isQueued(result) ? FeedbackStatus.Queued : FeedbackStatus.Sent;
      message.value = '';
    } catch (error) {
      status.value = FeedbackStatus.Failed;
      if (error instanceof AppError && error.code === AppErrorCode.Unauthorized) {
        onNavigate(ROUTE_WHEN_SIGNED_OUT);
      }
    }
  }

  /** The sheet opened: a sent note is gone from the box, and a failed one stays for another try. */
  function reset() {
    if (status.value !== FeedbackStatus.Failed) status.value = FeedbackStatus.Idle;
  }

  return { message, status, sending, done, canSend, messageKey, send, reset };
}
