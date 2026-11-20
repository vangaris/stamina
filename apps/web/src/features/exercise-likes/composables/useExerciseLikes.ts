import { AppError, AppErrorCode, getExerciseLikes, saveExerciseLikes } from '@stamina/app-core';
import { MAX_EXERCISE_LIKES } from '@stamina/domain';
import { computed, ref } from 'vue';
import { useMediator } from '../../../mediator.ts';
import { toMessageKey } from '../../../utils/to-message-key.ts';
import {
  ExerciseDislikesStatus,
  toggleExercise,
  useExerciseChoices,
} from '../../exercise-dislikes/index.ts';
import { EXERCISE_LIKES_ERROR_KEYS, ROUTE_WHEN_SIGNED_OUT } from '../config.ts';
import { ExerciseLikesMessageKey } from '../enums/exercise-likes-message-key.ts';
import type { UseExerciseLikesOptions } from '../types.ts';

const EDITABLE: readonly ExerciseDislikesStatus[] = [
  ExerciseDislikesStatus.Ready,
  ExerciseDislikesStatus.Saving,
  ExerciseDislikesStatus.Saved,
  ExerciseDislikesStatus.SaveFailed,
];

/**
 * The Exercises I like screen: the library to pick from, the person's saved list, ticking and
 * unticking, and saving the whole list. A like only shapes plans made after it (it ranks the
 * exercise ahead of otherwise equal ones, and a safety exclusion always wins), so the screen
 * says so. Nothing the person picks is logged.
 */
export function useExerciseLikes(options: UseExerciseLikesOptions) {
  const mediator = options.mediator ?? useMediator();
  const choices = useExerciseChoices({ ...options, mediator });

  const phase = ref<ExerciseDislikesStatus | undefined>();
  const selected = ref<string[]>([]);
  const messageKey = ref<ExerciseLikesMessageKey | undefined>();

  const status = computed(() => phase.value ?? choices.status.value);
  const saving = computed(() => status.value === ExerciseDislikesStatus.Saving);
  const full = computed(() => selected.value.length >= MAX_EXERCISE_LIKES);
  /** The list is shown and can be edited: ready, being saved, saved, or a save that failed. */
  const editable = computed(() => EDITABLE.includes(status.value));

  function leaveIfSignedOut(error: unknown): boolean {
    if (!(error instanceof AppError && error.code === AppErrorCode.Unauthorized)) return false;
    options.onNavigate(ROUTE_WHEN_SIGNED_OUT);
    return true;
  }

  async function load() {
    phase.value = undefined;
    await choices.load();
    if (choices.status.value !== ExerciseDislikesStatus.Ready) return;
    try {
      selected.value = [...(await mediator.send(getExerciseLikes())).exerciseIds];
    } catch (error) {
      if (leaveIfSignedOut(error)) return;
      phase.value = ExerciseDislikesStatus.LoadFailed;
    }
  }

  function toggle(id: string) {
    messageKey.value = undefined;
    if (phase.value === ExerciseDislikesStatus.Saved) phase.value = undefined;
    selected.value = toggleExercise(selected.value, id);
  }

  async function save() {
    if (saving.value) return;
    messageKey.value = undefined;
    phase.value = ExerciseDislikesStatus.Saving;
    try {
      const saved = await mediator.send(saveExerciseLikes({ exerciseIds: selected.value }));
      selected.value = [...saved.exerciseIds];
      phase.value = ExerciseDislikesStatus.Saved;
    } catch (error) {
      if (leaveIfSignedOut(error)) return;
      messageKey.value = toMessageKey(
        error,
        EXERCISE_LIKES_ERROR_KEYS,
        ExerciseLikesMessageKey.Failed,
      );
      phase.value = ExerciseDislikesStatus.SaveFailed;
    }
  }

  return {
    status,
    visible: choices.visible,
    query: choices.query,
    selected,
    full,
    messageKey,
    saving,
    editable,
    load,
    toggle,
    save,
  };
}
