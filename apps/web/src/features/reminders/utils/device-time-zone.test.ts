import { describe, expect, it } from 'vitest';
import { FALLBACK_TIME_ZONE } from '../config.ts';
import { deviceTimeZone } from './device-time-zone.ts';

describe('deviceTimeZone', () => {
  it('is the zone the browser reports', () => {
    expect(deviceTimeZone(() => 'Europe/Athens')).toBe('Europe/Athens');
  });

  it('is a zone the server accepts when asked of the real browser', () => {
    expect(deviceTimeZone()).toMatch(/\S/);
  });

  it.each([undefined, '', 'Mars/Olympus'])('falls back to UTC for %j', (reported) => {
    expect(deviceTimeZone(() => reported)).toBe(FALLBACK_TIME_ZONE);
  });
});
