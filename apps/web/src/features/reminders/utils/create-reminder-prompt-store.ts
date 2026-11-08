import { PROMPT_DISMISSED_VALUE } from '../config.ts';
import { ReminderStorageKey } from '../enums/reminder-storage-key.ts';
import type { ReminderPromptStorage, ReminderPromptStore } from '../types.ts';

/**
 * Remembers in `storage` that the person answered "Not now" to the daily reminder question, so it
 * is never asked again on this phone. Storage that is missing, full or blocked (private
 * browsing) is not an error: the question can then come back on the next visit.
 */
export function createReminderPromptStore(storage: ReminderPromptStorage): ReminderPromptStore {
  return {
    dismissed() {
      try {
        return storage.getItem(ReminderStorageKey.PromptDismissed) === PROMPT_DISMISSED_VALUE;
      } catch {
        return false;
      }
    },
    dismiss() {
      try {
        storage.setItem(ReminderStorageKey.PromptDismissed, PROMPT_DISMISSED_VALUE);
      } catch {
        // Nowhere to keep it.
      }
    },
  };
}
