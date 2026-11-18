import { ADVICE_QUESTIONS, AdviceQuestion, AdviceTopicKind } from '@stamina/contracts';
import { Locale } from '@stamina/i18n';
import { z } from 'zod';

/**
 * One Advice case: a topic as the server describes it (its kind, the names the model may see and
 * the related names the rules chose) and one ready-made question that topic kind offers, in the
 * person's language. Names are written out, not looked up, so a case never needs a database and
 * never changes when the library grows.
 */
export const adviceCaseSchema = z
  .object({
    id: z.string().min(1),
    locale: z.enum(Locale),
    topic: z.enum(AdviceTopicKind),
    names: z.array(z.string().min(1)),
    related: z.array(z.string().min(1)),
    question: z.enum(AdviceQuestion),
  })
  .refine(({ topic, question }) => ADVICE_QUESTIONS[topic].includes(question), {
    message: 'the topic kind does not offer this question',
    path: ['question'],
  });

export const adviceCasesSchema = z
  .array(adviceCaseSchema)
  .min(1)
  .refine((cases) => new Set(cases.map(({ id }) => id)).size === cases.length, 'case ids repeat');
