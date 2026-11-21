import type { IdeaWordSet } from '../data/change-idea-words.ts';

/** Whether any normalized word equals one of the set's words or starts with one of its stems. */
export function hasIdeaWords(words: readonly string[], set: IdeaWordSet): boolean {
  return words.some(
    (word) => set.words.includes(word) || set.stems.some((stem) => word.startsWith(stem)),
  );
}
