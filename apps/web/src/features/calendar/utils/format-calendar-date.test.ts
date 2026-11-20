import { Locale } from '@stamina/i18n';
import { describe, expect, it } from 'vitest';
import { DAY_HEADING_FORMAT, MONTH_HEADING_FORMAT, SHORT_DAY_FORMAT } from '../config';
import { formatCalendarDate } from './format-calendar-date';

describe('formatCalendarDate', () => {
  it('writes the day in English', () => {
    const heading = formatCalendarDate('2026-11-12', Locale.En, DAY_HEADING_FORMAT);
    expect(heading).toContain('Thursday');
    expect(heading).toContain('November');
    expect(heading).toContain('12');
    const short = formatCalendarDate('2026-11-12', Locale.En, SHORT_DAY_FORMAT);
    expect(short).toContain('Nov');
    expect(short).toContain('12');
    expect(formatCalendarDate('2026-11-12', Locale.En, MONTH_HEADING_FORMAT)).toBe('November 2026');
  });

  it('writes the day in Greek, the same day whatever the device zone', () => {
    expect(formatCalendarDate('2026-11-12', Locale.El, DAY_HEADING_FORMAT)).toContain('12');
    expect(formatCalendarDate('2026-11-12', Locale.El, DAY_HEADING_FORMAT)).toContain('Νοεμβρίου');
  });
});
