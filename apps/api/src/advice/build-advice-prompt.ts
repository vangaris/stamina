import { Locale } from '@stamina/i18n';
import { ADVICE_PROMPT_DATA_MARKER, ADVICE_QUESTION_INTENT } from './config.ts';
import type { AdviceContext } from './types.ts';

const LANGUAGE_INSTRUCTION: Record<Locale, string> = {
  [Locale.En]: '- Answer in English.',
  [Locale.El]:
    '- Answer in Greek (ελληνικά) as `locale` says: informal second person singular («εσύ», never «εσείς»), sentence case, natural modern Greek with monotonic accents.',
};

/**
 * The prompt for one Advice answer: fixed instructions, the question's fixed intent sentence and
 * one JSON data block with the language, the topic's kind and names and the related names the
 * rules chose. There is nowhere for a name, an age, a Check-in, a Screening result, an allergen
 * or a dislike to go. Changing the text means changing `ADVICE_PROMPT_VERSION`.
 */
export function buildAdvicePrompt({ topic, question, locale }: AdviceContext): string {
  const data = {
    locale,
    topic: topic.kind,
    names: topic.names,
    related: topic.related,
  };
  const instructions = [
    'You answer one short question about a training and food plan for someone who plays a sport.',
    `Question: ${ADVICE_QUESTION_INTENT[question]}`,
    'Rules:',
    '- Answer in at most three short sentences of plain, friendly wellness wording.',
    '- Never state a number: no calories, grams, sets, repetitions, loads, minutes or dates.',
    '- Never give medical, diagnostic, supplement, dose or treatment advice, and never mention illness, injury, pain or medicine.',
    '- Never tell the person to change their plan: you explain and suggest in words only.',
    '- Use only the names in the data. Do not invent foods or exercises that are not named.',
    LANGUAGE_INSTRUCTION[locale],
    'Answer with JSON only: {"answer":"<your answer>"}.',
  ];
  return instructions.join('\n') + ADVICE_PROMPT_DATA_MARKER + JSON.stringify(data);
}
