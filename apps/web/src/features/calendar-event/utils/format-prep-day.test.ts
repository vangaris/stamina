import { Locale } from '@stamina/i18n';
import { describe, expect, it } from 'vitest';
import { formatPrepDay } from './format-prep-day.ts';

describe('formatPrepDay', () => {
  it('writes the weekday, day and month of the day itself in English', () => {
    expect(formatPrepDay('2026-11-16', Locale.En)).toBe('Mon, Nov 16');
  });

  it('writes it in Greek, with Greek letters', () => {
    expect(formatPrepDay('2026-11-16', Locale.El)).toMatch(/[Α-Ωα-ω]/);
  });
});
