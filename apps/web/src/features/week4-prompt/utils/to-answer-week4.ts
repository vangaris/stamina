import type { AnswerWeek4 } from '@stamina/contracts';
import { PayAnswer } from '../enums/pay-answer.ts';

export interface Week4Draft {
  pay: PayAnswer | undefined;
  nps: number | undefined;
  note: string;
}

/** The answer to send, or `undefined` while a question is unanswered. A blank note is left out. */
export function toAnswerWeek4(id: string, { pay, nps, note }: Week4Draft): AnswerWeek4 | undefined {
  if (pay === undefined || nps === undefined) return undefined;
  const message = note.trim();
  return {
    id,
    wouldPay: pay === PayAnswer.Yes,
    nps,
    ...(message === '' ? {} : { message }),
  };
}
