import { describe, expect, it } from 'vitest';
import { toSubmitFeedback } from './to-submit-feedback.ts';

describe('toSubmitFeedback', () => {
  it('keeps the id and trims the message', () => {
    expect(toSubmitFeedback('id-1', '  Add a rest timer.\n')).toEqual({
      id: 'id-1',
      message: 'Add a rest timer.',
    });
  });

  it('is nothing for an empty or blank message', () => {
    expect(toSubmitFeedback('id-1', '')).toBeUndefined();
    expect(toSubmitFeedback('id-1', ' \n\t ')).toBeUndefined();
  });
});
