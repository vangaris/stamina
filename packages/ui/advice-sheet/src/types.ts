import type { AdviceSheetStatus } from './enums/advice-sheet-status.ts';

/** One ready-made question: the id the parent understands and the words the person reads. */
export interface AdviceSheetQuestion {
  id: string;
  label: string;
}

export interface AdviceSheetProps {
  /** Heading of the sheet; also its accessible name. */
  title: string;
  /** Accessible name of the close button. */
  closeLabel: string;
  /** The word before the topic ("About"). */
  aboutLabel: string;
  /** What the person picked, in words: "Lunch · chicken and rice". */
  topic: string;
  /** The ready-made questions this topic offers, in order. */
  questions: readonly AdviceSheetQuestion[];
  /** Names the list of questions for assistive technology. */
  questionsLabel: string;
  status: AdviceSheetStatus;
  /** The question being answered or answered, in words. Shown above the answer. */
  asked?: string | undefined;
  /** The answer, when `status` is `Answered`. */
  answer?: string | undefined;
  /** Said while the answer is on its way. */
  loadingText: string;
  /** Said when there is no answer to give right now. */
  unavailableText: string;
  /** The button that goes back to the questions. */
  askAnotherLabel: string;
}

export interface AdviceSheetEmits {
  /** A question was picked. */
  (event: 'ask', id: string): void;
  /** "Ask another": back to the questions. */
  (event: 'ask-another'): void;
}
