import { z } from 'zod';
import {
  ADVICE_ANSWER_MAX_LENGTH,
  EXERCISE_ID_MAX_LENGTH,
  MAX_ADVICE_MEAL_INGREDIENTS,
} from './config.ts';
import { AdviceStatus } from './enums/advice-status.ts';
import { AdviceTopicKind } from './enums/advice-topic-kind.ts';
import { AdviceUnavailableReason } from './enums/advice-unavailable-reason.ts';
import { AdviceQuestion } from './enums/advice-question.ts';
import { foodIdSchema } from './meal-log-schema.ts';
import { ADVICE_QUESTIONS } from './utils/advice-questions.ts';

/**
 * What the person is asking about, by id: the server looks the names up, so the client never
 * sends text about the plan. `meal` names the ingredients the slide shows.
 */
export const adviceTopicSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal(AdviceTopicKind.Plan) }),
  z.object({
    kind: z.literal(AdviceTopicKind.Meal),
    ingredientIds: z.array(foodIdSchema).min(1).max(MAX_ADVICE_MEAL_INGREDIENTS),
  }),
  z.object({ kind: z.literal(AdviceTopicKind.Food), ingredientId: foodIdSchema }),
  z.object({ kind: z.literal(AdviceTopicKind.Session), sessionId: z.uuid() }),
  z.object({
    kind: z.literal(AdviceTopicKind.Exercise),
    exerciseId: z.string().min(1).max(EXERCISE_ID_MAX_LENGTH),
  }),
  /** A day of the Calendar, `YYYY-MM-DD`. */
  z.object({ kind: z.literal(AdviceTopicKind.Day), date: z.iso.date() }),
  /** A week of the Calendar, by its first day, `YYYY-MM-DD`. */
  z.object({ kind: z.literal(AdviceTopicKind.Week), startsOn: z.iso.date() }),
  z.object({ kind: z.literal(AdviceTopicKind.Event), activityId: z.uuid() }),
]);

/**
 * `POST /advice`: one ready-made question about one topic. A question the topic kind does not
 * offer is invalid. Health data: never logged, never stored.
 */
export const adviceRequestSchema = z
  .object({ topic: adviceTopicSchema, question: z.enum(AdviceQuestion) })
  .refine(({ topic, question }) => ADVICE_QUESTIONS[topic.kind].includes(question), {
    message: 'question not offered for this topic',
    path: ['question'],
  });

/** The answer is always `200`: text, or why there is none. */
export const adviceResultSchema = z.discriminatedUnion('status', [
  z.object({
    status: z.literal(AdviceStatus.Ok),
    text: z.string().min(1).max(ADVICE_ANSWER_MAX_LENGTH),
    /**
     * A pending suggestion about this day, week or Event that the person can change the plan
     * through (the Change flow), chosen by the rules and never by the model; absent when there is none.
     */
    suggestionId: z.uuid().optional(),
  }),
  z.object({
    status: z.literal(AdviceStatus.Unavailable),
    reason: z.enum(AdviceUnavailableReason),
  }),
]);
