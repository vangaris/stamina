import { describe, expect, it } from 'vitest';
import { PayAnswer } from '../enums/pay-answer.ts';
import { Week4MessageKey } from '../enums/week4-message-key.ts';
import { toPayOptions } from './to-pay-options.ts';

describe('toPayOptions', () => {
  it('is a yes chip then a no chip, each labelled by its own message', () => {
    const labels: Record<string, string> = {
      [Week4MessageKey.PayYes]: 'Yes',
      [Week4MessageKey.PayNo]: 'No',
    };

    expect(toPayOptions((key) => labels[key] ?? key)).toEqual([
      { value: PayAnswer.Yes, label: 'Yes' },
      { value: PayAnswer.No, label: 'No' },
    ]);
  });
});
