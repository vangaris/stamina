import { ERROR_MESSAGE_KEYS } from '../config.ts';
import type { ReminderMessageKey } from '../enums/reminder-message-key.ts';

/** Whether the message says something went wrong (announced at once) rather than confirming. */
export function isErrorMessageKey(key: ReminderMessageKey | undefined): boolean {
  return key !== undefined && ERROR_MESSAGE_KEYS.includes(key);
}
