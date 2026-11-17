import type { AdviceQuestion, AdviceTopicKind } from '@stamina/contracts';
import type { Locale } from '@stamina/i18n';

/**
 * What the model may know about a topic: its kind, a name or names and, for a Session or an
 * exercise, the names of related items the rules chose. Names only: nothing about the person.
 */
export interface AdviceTopicDescription {
  kind: AdviceTopicKind;
  /** The item's own name, or the foods or exercises it holds, in English. */
  names: readonly string[];
  /** For a Session: its focus. For an exercise: the easier and harder variants, when there are any. */
  related: readonly string[];
}

export interface AdviceContext {
  topic: AdviceTopicDescription;
  question: AdviceQuestion;
  locale: Locale;
}
