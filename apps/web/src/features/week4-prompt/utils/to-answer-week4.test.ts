import { describe, expect, it } from 'vitest';
import { PayAnswer } from '../enums/pay-answer.ts';
import { toAnswerWeek4 } from './to-answer-week4.ts';

describe('toAnswerWeek4', () => {
  it('turns yes and no into wouldPay and keeps the score, with a trimmed note', () => {
    expect(toAnswerWeek4('id-1', { pay: PayAnswer.Yes, nps: 9, note: ' Great. ' })).toEqual({
      id: 'id-1',
      wouldPay: true,
      nps: 9,
      message: 'Great.',
    });
    expect(toAnswerWeek4('id-1', { pay: PayAnswer.No, nps: 0, note: '' })).toEqual({
      id: 'id-1',
      wouldPay: false,
      nps: 0,
    });
  });

  it('leaves out a blank note', () => {
    expect(toAnswerWeek4('id-1', { pay: PayAnswer.Yes, nps: 5, note: '  \n' })).not.toHaveProperty(
      'message',
    );
  });

  it('is nothing while either question is unanswered, even for a score of 0', () => {
    expect(toAnswerWeek4('id-1', { pay: undefined, nps: 5, note: '' })).toBeUndefined();
    expect(toAnswerWeek4('id-1', { pay: PayAnswer.Yes, nps: undefined, note: '' })).toBeUndefined();
  });
});
