import { submitFeedbackSchema, type SubmitFeedback } from '@stamina/contracts';
import { z } from 'zod';
import { defineRequest } from '../define-request.ts';
import { OfflinePolicy } from '../enums/offline-policy.ts';
import { RequestType } from '../enums/request-type.ts';
import type { Services, Stores, SubmitFeedbackRequest } from '../types.ts';

/** `feedback.id` comes from `newId()`, made once when the person presses Send, so a resend is recognised. */
export const submitFeedback = (feedback: SubmitFeedback): SubmitFeedbackRequest => ({
  type: RequestType.SubmitFeedback,
  feedback,
});

/**
 * Sends a note from the feedback button. Offline (or when the network drops mid-send) it waits in
 * the offline queue and resolves `QUEUED_RESULT`; a repeat of an id the server has is not an error
 * (`recorded` false). An empty or too long message is rejected by the schema before anything is
 * sent or queued. Never logged: it is what the person wrote.
 */
export const submitFeedbackDefinition = defineRequest<SubmitFeedbackRequest, Services, Stores>({
  schema: z.object({
    type: z.literal(RequestType.SubmitFeedback),
    feedback: submitFeedbackSchema,
  }),
  offline: OfflinePolicy.Queue,
  handler: ({ feedback }, { services }) => services.api.submitFeedback(feedback),
});
