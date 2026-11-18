import { ADVICE_ANSWER_MAX_LENGTH } from '@stamina/contracts';
import { z } from 'zod';

/** What the model returns: one short plain answer. The check (`findAdviceProblem`) judges the words. */
export const adviceAnswerSchema = z.object({
  answer: z.string().trim().min(1).max(ADVICE_ANSWER_MAX_LENGTH),
});
