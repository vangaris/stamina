import { FEEDBACK_MESSAGE_MAX_LENGTH, MAX_NPS_SCORE, MIN_NPS_SCORE } from '@stamina/domain';
import { describe, expect, it } from 'vitest';
import { answerWeek4Schema, submitFeedbackSchema } from './feedback-schema.ts';

const ID = '0192f3a4-5b6c-7d8e-9f01-23456789abcd';

describe('submitFeedbackSchema', () => {
  it('trims the message and bounds it from one character to the longest note', () => {
    expect(submitFeedbackSchema.parse({ id: ID, message: '  hi  ' }).message).toBe('hi');
    expect(
      submitFeedbackSchema.safeParse({ id: ID, message: 'x'.repeat(FEEDBACK_MESSAGE_MAX_LENGTH) })
        .success,
    ).toBe(true);
    for (const message of ['', '   ', 'x'.repeat(FEEDBACK_MESSAGE_MAX_LENGTH + 1)]) {
      expect(submitFeedbackSchema.safeParse({ id: ID, message }).success).toBe(false);
    }
  });

  it('needs an id that is a UUID', () => {
    expect(submitFeedbackSchema.safeParse({ id: 'x', message: 'hi' }).success).toBe(false);
  });
});

describe('answerWeek4Schema', () => {
  it('takes a yes or no, a whole score from the lowest to the highest and an optional note', () => {
    for (const nps of [MIN_NPS_SCORE, MAX_NPS_SCORE]) {
      expect(answerWeek4Schema.safeParse({ id: ID, wouldPay: false, nps }).success).toBe(true);
    }
    expect(
      answerWeek4Schema.parse({ id: ID, wouldPay: true, nps: 7, message: ' fine ' }).message,
    ).toBe('fine');
    for (const nps of [MIN_NPS_SCORE - 1, MAX_NPS_SCORE + 1, 6.5, '7']) {
      expect(answerWeek4Schema.safeParse({ id: ID, wouldPay: true, nps }).success).toBe(false);
    }
    expect(answerWeek4Schema.safeParse({ id: ID, wouldPay: 'yes', nps: 5 }).success).toBe(false);
    expect(
      answerWeek4Schema.safeParse({ id: ID, wouldPay: true, nps: 5, message: '' }).success,
    ).toBe(false);
  });
});
