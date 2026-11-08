import { describe, expect, it } from 'vitest';
import { ReminderStorageKey } from '../enums/reminder-storage-key.ts';
import { createMemoryStorage } from '../testing/create-memory-storage.ts';
import type { ReminderPromptStorage } from '../types.ts';
import { createReminderPromptStore } from './create-reminder-prompt-store.ts';

const blocked: ReminderPromptStorage = {
  getItem: () => {
    throw new Error('blocked');
  },
  setItem: () => {
    throw new Error('blocked');
  },
  removeItem: () => {
    throw new Error('blocked');
  },
};

describe('createReminderPromptStore', () => {
  it('has not been dismissed at first', () => {
    expect(createReminderPromptStore(createMemoryStorage()).dismissed()).toBe(false);
  });

  it('remembers "Not now" for the next visit', () => {
    const storage = createMemoryStorage();

    createReminderPromptStore(storage).dismiss();

    expect(createReminderPromptStore(storage).dismissed()).toBe(true);
  });

  it('reads anything else under the key as not dismissed', () => {
    const storage = createMemoryStorage({ [ReminderStorageKey.PromptDismissed]: 'maybe' });

    expect(createReminderPromptStore(storage).dismissed()).toBe(false);
  });

  it('copes with storage that refuses', () => {
    const store = createReminderPromptStore(blocked);

    expect(store.dismissed()).toBe(false);
    expect(() => store.dismiss()).not.toThrow();
  });
});
