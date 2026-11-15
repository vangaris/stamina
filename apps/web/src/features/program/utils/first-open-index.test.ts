import { describe, expect, it } from 'vitest';
import { SessionProgress } from '../enums/session-progress.ts';
import { firstOpenIndex } from './first-open-index.ts';

const sessions = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];

describe('firstOpenIndex', () => {
  it('starts on the first Session that is not done', () => {
    expect(firstOpenIndex(sessions, { a: SessionProgress.Done })).toBe(1);
    expect(
      firstOpenIndex(sessions, { a: SessionProgress.Done, b: SessionProgress.InProgress }),
    ).toBe(1);
  });

  it('starts on the first one when nothing is done or nothing is known yet', () => {
    expect(firstOpenIndex(sessions, {})).toBe(0);
  });

  it('ends on the last Session when all are done, and on 0 when there are none', () => {
    expect(
      firstOpenIndex(sessions, {
        a: SessionProgress.Done,
        b: SessionProgress.Done,
        c: SessionProgress.Done,
      }),
    ).toBe(2);
    expect(firstOpenIndex([], {})).toBe(0);
  });
});
