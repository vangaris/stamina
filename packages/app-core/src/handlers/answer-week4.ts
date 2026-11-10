import {
  answerWeek4Schema,
  ApiError,
  HttpStatus,
  RecordStatus,
  type AnswerWeek4,
} from '@stamina/contracts';
import { z } from 'zod';
import { defineRequest } from '../define-request.ts';
import { OfflinePolicy } from '../enums/offline-policy.ts';
import { RequestType } from '../enums/request-type.ts';
import type { AnswerWeek4Request, Services, Stores } from '../types.ts';

/** `answer.id` comes from `newId()`, made once when the person presses Send, so a resend is recognised. */
export const answerWeek4 = (answer: AnswerWeek4): AnswerWeek4Request => ({
  type: RequestType.AnswerWeek4,
  answer,
});

/**
 * Sends the person's one answer to the week-4 prompt (would they pay, NPS, optional note). Online
 * only: offline it rejects `AppErrorCode.Offline` and the prompt stays due. An answer the server
 * already has (`409`: answered on another device) counts as answered (`recorded` false), so the
 * prompt can go. A score outside 0 to 10 is rejected by the schema before anything is sent; an
 * answer outside the person's days 22 to 28 is an error. Never logged.
 */
export const answerWeek4Definition = defineRequest<AnswerWeek4Request, Services, Stores>({
  schema: z.object({
    type: z.literal(RequestType.AnswerWeek4),
    answer: answerWeek4Schema,
  }),
  offline: OfflinePolicy.Never,
  handler: async ({ answer }, { services }) => {
    try {
      return await services.api.answerWeek4(answer);
    } catch (thrown) {
      if (thrown instanceof ApiError && thrown.status === HttpStatus.Conflict) {
        return { status: RecordStatus.Saved, recorded: false };
      }
      throw thrown;
    }
  },
});
