import { afterEach, describe, expect, it, vi } from 'vitest';
import { logReminderError } from './log-reminder-error.ts';

describe('logReminderError', () => {
  afterEach(() => vi.restoreAllMocks());

  it('logs the event and the class name, never the message', () => {
    const log = vi.spyOn(console, 'log').mockImplementation(() => {});

    logReminderError(new TypeError('https://fcm.googleapis.com/x?token=secret'));

    expect(log).toHaveBeenCalledTimes(1);
    const line = String(log.mock.calls[0]?.[0]);
    expect(JSON.parse(line)).toEqual({ event: 'reminder_error', error_type: 'TypeError' });
    expect(line).not.toContain('secret');
  });

  it('logs a fixed name for a throw that is not an Error', () => {
    const log = vi.spyOn(console, 'log').mockImplementation(() => {});

    logReminderError('private-address@example.com');

    const line = String(log.mock.calls[0]?.[0]);
    expect(JSON.parse(line)).toEqual({ event: 'reminder_error', error_type: 'unknown' });
    expect(line).not.toContain('private-address');
  });
});
