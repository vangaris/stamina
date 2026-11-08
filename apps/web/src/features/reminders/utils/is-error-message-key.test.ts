import { describe, expect, it } from 'vitest';
import { ReminderMessageKey } from '../enums/reminder-message-key.ts';
import { isErrorMessageKey } from './is-error-message-key.ts';

describe('isErrorMessageKey', () => {
  it.each([
    ReminderMessageKey.SaveFailed,
    ReminderMessageKey.Offline,
    ReminderMessageKey.EmailInvalid,
    ReminderMessageKey.PushDenied,
    ReminderMessageKey.PushFailed,
    ReminderMessageKey.PromptFailed,
    ReminderMessageKey.PromptRefused,
  ])('says %s went wrong', (key) => {
    expect(isErrorMessageKey(key)).toBe(true);
  });

  it.each([
    ReminderMessageKey.Saved,
    ReminderMessageKey.PushOn,
    ReminderMessageKey.PushOff,
    ReminderMessageKey.PromptDone,
    ReminderMessageKey.PromptDonePush,
    ReminderMessageKey.PromptNoChannel,
    undefined,
  ])('says %s only confirms', (key) => {
    expect(isErrorMessageKey(key)).toBe(false);
  });
});
