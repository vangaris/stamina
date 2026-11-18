import { HARNESS_ADVICE_TEXT } from './config.ts';
import { dataOfPrompt } from './prompt-data.ts';
import type { AdvicePromptData } from './types.ts';

/**
 * An Advice answer for the offline harness: one fixed, neutral sentence in the language the
 * prompt's data names. It carries no number, no never-advise term and Greek letters for Greek, so
 * it exercises the prompt builder, the schema and the check end to end and proves nothing about a
 * model.
 */
export function harnessAdviceAnswer(prompt: string) {
  const { locale } = dataOfPrompt<AdvicePromptData>(prompt);
  return { answer: HARNESS_ADVICE_TEXT[locale] };
}
