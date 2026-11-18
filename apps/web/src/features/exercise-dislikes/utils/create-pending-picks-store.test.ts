import { MAX_EXERCISE_DISLIKES } from '@stamina/domain';
import { describe, expect, it } from 'vitest';
import { ExerciseDislikesStorageKey } from '../enums/exercise-dislikes-storage-key.ts';
import { createPendingPicksStore } from './create-pending-picks-store.ts';

const memoryStorage = () => {
  const data = new Map<string, string>();
  return {
    data,
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
    removeItem: (key: string) => void data.delete(key),
  };
};

describe('createPendingPicksStore', () => {
  it('holds the picks and hands them back, then forgets them on clear', () => {
    const store = createPendingPicksStore(memoryStorage());
    expect(store.read()).toEqual([]);

    store.save(['push-up', 'split-squat']);
    expect(store.read()).toEqual(['push-up', 'split-squat']);

    store.clear();
    expect(store.read()).toEqual([]);
  });

  it('holds nothing for an empty list', () => {
    const storage = memoryStorage();
    const store = createPendingPicksStore(storage);
    store.save(['push-up']);

    store.save([]);

    expect(storage.data.size).toBe(0);
  });

  it('reads a value that is not a short list of ids as nothing', () => {
    const storage = memoryStorage();
    const store = createPendingPicksStore(storage);
    for (const raw of [
      'not json',
      '{"a":1}',
      '[1,2]',
      '[""]',
      JSON.stringify(Array.from({ length: MAX_EXERCISE_DISLIKES + 1 }, (_, i) => `e${i}`)),
    ]) {
      storage.data.set(ExerciseDislikesStorageKey.PendingPicks, raw);
      expect(store.read()).toEqual([]);
    }
  });

  it('is not an error when storage throws', () => {
    const broken = {
      getItem: () => {
        throw new Error('blocked');
      },
      setItem: () => {
        throw new Error('full');
      },
      removeItem: () => {
        throw new Error('blocked');
      },
    };
    const store = createPendingPicksStore(broken);

    expect(() => store.save(['push-up'])).not.toThrow();
    expect(store.read()).toEqual([]);
    expect(() => store.clear()).not.toThrow();
  });
});
