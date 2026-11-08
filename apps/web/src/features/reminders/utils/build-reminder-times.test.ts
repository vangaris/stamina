import { REMINDER_SLOT_MINUTES, REMINDER_TIME_PATTERN } from '@stamina/domain';
import { describe, expect, it } from 'vitest';
import { DEFAULT_REMINDER_TIME } from '../config.ts';
import { buildReminderTimes } from './build-reminder-times.ts';

describe('buildReminderTimes', () => {
  it('lists every quarter hour from 00:00 to 23:45', () => {
    const times = buildReminderTimes();

    expect(times).toHaveLength(96);
    expect(times.slice(0, 5)).toEqual(['00:00', '00:15', '00:30', '00:45', '01:00']);
    expect(times.at(-1)).toBe('23:45');
  });

  it('only lists times the server accepts, and the default one', () => {
    const times = buildReminderTimes(REMINDER_SLOT_MINUTES);

    expect(times.every((time) => REMINDER_TIME_PATTERN.test(time))).toBe(true);
    expect(times).toContain(DEFAULT_REMINDER_TIME);
  });

  it('follows the slot it is given', () => {
    expect(buildReminderTimes(360)).toEqual(['00:00', '06:00', '12:00', '18:00']);
  });
});
