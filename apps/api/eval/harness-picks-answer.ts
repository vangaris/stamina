import { dataOfPrompt } from './prompt-data.ts';
import type { SessionPicksPromptData } from './types.ts';

/** A Session picks answer that takes the first candidates of each slot, never repeating an id. */
export function harnessPicksAnswer(prompt: string) {
  const used = new Set<string>();
  const picks = dataOfPrompt<SessionPicksPromptData>(prompt).slots.flatMap(
    ({ slot, count, candidates }) => {
      const chosen = candidates.filter((id) => !used.has(id)).slice(0, count);
      for (const id of chosen) used.add(id);
      return chosen.map((exerciseId) => ({ slot, exerciseId, reason: 'First candidate.' }));
    },
  );
  return { picks };
}
