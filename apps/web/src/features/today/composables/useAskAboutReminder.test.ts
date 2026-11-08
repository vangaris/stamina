import { describe, expect, it } from 'vitest';
import { useAskAboutReminder } from './useAskAboutReminder.ts';

describe('useAskAboutReminder', () => {
  it('does not ask before a Check-in exists', () => {
    const { asking } = useAskAboutReminder();

    expect(asking.value).toBe(false);
  });

  it('asks once a Check-in exists, and keeps asking', () => {
    const { asking, checkinExists } = useAskAboutReminder();

    checkinExists();
    checkinExists();

    expect(asking.value).toBe(true);
  });
});
