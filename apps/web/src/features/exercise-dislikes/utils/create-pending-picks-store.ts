import { MAX_EXERCISE_DISLIKES } from '@stamina/domain';
import { ExerciseDislikesStorageKey } from '../enums/exercise-dislikes-storage-key.ts';
import type { PendingPicksStorage, PendingPicksStore } from '../types.ts';

const isIdList = (value: unknown): value is string[] =>
  Array.isArray(value) &&
  value.length <= MAX_EXERCISE_DISLIKES &&
  value.every((item) => typeof item === 'string' && item.length > 0);

/**
 * Keeps the exercises picked in onboarding in `storage` (tab-scoped `sessionStorage`) until the
 * consent screen has been passed. Storage that is missing, full or blocked is not an error: the
 * picks are then simply lost and the person sets them again in Settings. A stored value that is
 * not a short list of ids reads as nothing.
 */
export function createPendingPicksStore(storage: PendingPicksStorage): PendingPicksStore {
  return {
    read() {
      try {
        const raw = storage.getItem(ExerciseDislikesStorageKey.PendingPicks);
        const parsed: unknown = raw === null ? [] : JSON.parse(raw);
        return isIdList(parsed) ? [...new Set(parsed)] : [];
      } catch {
        return [];
      }
    },
    save(exerciseIds) {
      try {
        if (exerciseIds.length === 0) {
          storage.removeItem(ExerciseDislikesStorageKey.PendingPicks);
          return;
        }
        storage.setItem(ExerciseDislikesStorageKey.PendingPicks, JSON.stringify(exerciseIds));
      } catch {
        // Nowhere to keep it.
      }
    },
    clear() {
      try {
        storage.removeItem(ExerciseDislikesStorageKey.PendingPicks);
      } catch {
        // Nothing to clear.
      }
    },
  };
}
