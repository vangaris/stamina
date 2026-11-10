import type { SubmitFeedback } from '@stamina/contracts';

/** The note to send: the id and the trimmed message, or `undefined` when nothing but spaces was written. */
export function toSubmitFeedback(id: string, message: string): SubmitFeedback | undefined {
  const trimmed = message.trim();
  return trimmed === '' ? undefined : { id, message: trimmed };
}
