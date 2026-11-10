import {
  FEEDBACK_MESSAGE_MAX_LENGTH,
  FeedbackKind,
  MAX_NPS_SCORE,
  MIN_NPS_SCORE,
} from '@stamina/domain';
import { z } from 'zod';
import { RecordStatus } from './enums/record-status.ts';

/** A note after trimming: at least one character, at most `FEEDBACK_MESSAGE_MAX_LENGTH`. */
const message = z.string().trim().min(1).max(FEEDBACK_MESSAGE_MAX_LENGTH);

/** `POST /feedback`: a free-text note from the feedback button. The id is made on the device, so a replay is recognised. */
export const submitFeedbackSchema = z.object({ id: z.uuid(), message });

/** `POST /feedback/week4`: would the person pay, how likely they are to recommend Stamina (NPS), and an optional note. */
export const answerWeek4Schema = z.object({
  id: z.uuid(),
  wouldPay: z.boolean(),
  nps: z.number().int().min(MIN_NPS_SCORE).max(MAX_NPS_SCORE),
  message: message.optional(),
});

/** Both feedback writes answer `200` with `Saved`; `recorded` is false for a replay of an id the server has. */
export const recordFeedbackResultSchema = z.object({
  status: z.literal(RecordStatus.Saved),
  recorded: z.boolean(),
});

/** `GET /feedback/prompt`: whether the week-4 prompt is due (in the person's days 22 to 28, not answered yet). */
export const feedbackPromptSchema = z.object({ due: z.boolean() });

/** A piece of feedback in the data export. */
export const exportedFeedbackSchema = z.object({
  id: z.uuid(),
  kind: z.enum(FeedbackKind),
  message: z.string().nullable(),
  wouldPay: z.boolean().nullable(),
  nps: z.number().int().nullable(),
  createdAt: z.iso.datetime(),
});
