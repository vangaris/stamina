import { Locale } from '@stamina/i18n';
import { dataOfPrompt } from './prompt-data.ts';
import type { SessionPicksPromptData } from './types.ts';

const HARNESS_REASON: Record<Locale, string> = {
  [Locale.En]: 'First candidate.',
  [Locale.El]: 'Πρώτη επιλογή.',
};

/**
 * A Session picks answer that takes the first candidates of each slot, never repeating an id,
 * with its reason in the language the prompt asks for.
 */
export function harnessPicksAnswer(prompt: string) {
  const used = new Set<string>();
  const { locale, slots } = dataOfPrompt<SessionPicksPromptData>(prompt);
  const picks = slots.flatMap(({ slot, count, candidates }) => {
    const chosen = candidates.filter((id) => !used.has(id)).slice(0, count);
    for (const id of chosen) used.add(id);
    return chosen.map((exerciseId) => ({ slot, exerciseId, reason: HARNESS_REASON[locale] }));
  });
  return { picks };
}
