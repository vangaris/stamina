import { Locale } from '@stamina/i18n';
import { describe, expect, it } from 'vitest';
import { CalendarView } from '../enums/calendar-view';
import { formatRangeLabel } from './format-range-label';

const RANGE = { from: '2026-11-09', to: '2026-11-15' };

describe('formatRangeLabel', () => {
  it('names the day for the Day view', () => {
    const label = formatRangeLabel(CalendarView.Day, '2026-11-12', RANGE, Locale.En);
    expect(label).toContain('Thursday');
    expect(label).toContain('12');
  });

  it('gives the first and last day for the Week view', () => {
    const label = formatRangeLabel(CalendarView.Week, '2026-11-12', RANGE, Locale.En);
    expect(label).toContain('9');
    expect(label).toContain('15');
    expect(label).toContain('–');
  });

  it('names the month of the anchor, not the month the grid starts in', () => {
    expect(
      formatRangeLabel(
        CalendarView.Month,
        '2026-11-12',
        { from: '2026-10-26', to: '2026-12-06' },
        Locale.En,
      ),
    ).toBe('November 2026');
  });
});
