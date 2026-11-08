import { AppError, AppErrorCode } from '@stamina/app-core';
import { describe, expect, it } from 'vitest';
import { ReminderMessageKey } from '../enums/reminder-message-key.ts';
import { toReminderMessageKey } from './to-reminder-message-key.ts';

const keyFor = (code: AppErrorCode) =>
  toReminderMessageKey(new AppError(code), ReminderMessageKey.SaveFailed);

describe('toReminderMessageKey', () => {
  it('says the address is invalid when the request was refused', () => {
    expect(keyFor(AppErrorCode.ValidationFailed)).toBe(ReminderMessageKey.EmailInvalid);
  });

  it('says what the caller asks for when the request was refused and there is no email field', () => {
    expect(
      toReminderMessageKey(
        new AppError(AppErrorCode.ValidationFailed),
        ReminderMessageKey.PromptFailed,
        ReminderMessageKey.PromptRefused,
      ),
    ).toBe(ReminderMessageKey.PromptRefused);
  });

  it('says to get online without signal', () => {
    expect(keyFor(AppErrorCode.Offline)).toBe(ReminderMessageKey.Offline);
  });

  it('uses the fallback for any other app error and for anything thrown', () => {
    expect(keyFor(AppErrorCode.Unknown)).toBe(ReminderMessageKey.SaveFailed);
    expect(toReminderMessageKey(new Error('x'), ReminderMessageKey.PushFailed)).toBe(
      ReminderMessageKey.PushFailed,
    );
  });
});
