import { AppError, AppErrorCode } from '@stamina/app-core';
import { ReminderMessageKey } from '../enums/reminder-message-key.ts';

/**
 * What to tell the person when a reminder request failed. A refused body can only be the email
 * (the time comes from a fixed list and the zone from the browser): `refused` says so, by default
 * as a bad address in the email field; a screen with no email field passes its own message. No
 * signal is `Offline`, and anything else is `fallback`, the generic message of what was being done.
 */
export function toReminderMessageKey(
  error: unknown,
  fallback: ReminderMessageKey,
  refused: ReminderMessageKey = ReminderMessageKey.EmailInvalid,
): ReminderMessageKey {
  if (!(error instanceof AppError)) return fallback;
  if (error.code === AppErrorCode.ValidationFailed) return refused;
  if (error.code === AppErrorCode.Offline) return ReminderMessageKey.Offline;
  return fallback;
}
