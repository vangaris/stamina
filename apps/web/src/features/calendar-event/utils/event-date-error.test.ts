import { describe, expect, it } from 'vitest';
import { EventMessageKey } from '../enums/event-message-key.ts';
import { eventDateError } from './event-date-error.ts';

describe('eventDateError', () => {
  it('accepts yesterday through a year ahead', () => {
    expect(eventDateError('2026-11-05', '2026-11-06')).toBeUndefined();
    expect(eventDateError('2026-11-06', '2026-11-06')).toBeUndefined();
    expect(eventDateError('2027-11-06', '2026-11-06')).toBeUndefined();
  });

  it('refuses a day too far back or too far ahead', () => {
    expect(eventDateError('2026-11-04', '2026-11-06')).toBe(EventMessageKey.OutOfRange);
    expect(eventDateError('2027-11-07', '2026-11-06')).toBe(EventMessageKey.OutOfRange);
  });

  it('asks for a day when there is none', () => {
    expect(eventDateError('', '2026-11-06')).toBe(EventMessageKey.MissingDate);
    expect(eventDateError('soon', '2026-11-06')).toBe(EventMessageKey.MissingDate);
  });
});
