import { HEALTH_WORDS } from '../data/change-idea-words.ts';
import { hasIdeaWords } from './has-idea-words.ts';
import { normalizeIdeaText } from './normalize-idea-text.ts';

/**
 * Whether a typed idea talks about pain, injury or illness, in English or Greek. When it does the
 * flow gives the fixed safe reply and points to the Check-in; it never offers an Option and never
 * lets the AI see the text. Errs towards true: a false alarm costs a reply, a miss costs trust.
 */
export function detectHealthWording(text: string): boolean {
  return hasIdeaWords(normalizeIdeaText(text), HEALTH_WORDS);
}
