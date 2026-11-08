import { AppError, AppErrorCode } from '@stamina/app-core';
import { ReminderMessageKey } from '../enums/reminder-message-key.ts';

/**
 * What to tell the person when a reminder request failed. A refused body can only be the email
 * (the time comes from a fixed list and the zone from the browser), no signal is `Offline`, and
 * anything else is `fallback`, the generic message of what was being done.
 */
export function toReminderMessageKey(
  error: unknown,
  fallback: ReminderMessageKey,
): ReminderMessageKey {
  if (!(error instanceof AppError)) return fallback;
  if (error.code === AppErrorCode.ValidationFailed) return ReminderMessageKey.EmailInvalid;
  if (error.code === AppErrorCode.Offline) return ReminderMessageKey.Offline;
  return fallback;
}
