import { AppError, AppErrorCode, getTrainingStyle, saveTrainingStyle } from '@stamina/app-core';
import { TrainingStyle } from '@stamina/domain';
import { computed, ref } from 'vue';
import { useMediator } from '../../../mediator.ts';
import { toMessageKey } from '../../../utils/to-message-key.ts';
import { NO_STYLE, ROUTE_WHEN_SIGNED_OUT, TRAINING_STYLE_ERROR_KEYS } from '../config.ts';
import { TrainingStyleMessageKey } from '../enums/training-style-message-key.ts';
import { TrainingStyleStatus } from '../enums/training-style-status.ts';
import type { UseTrainingStyleOptions } from '../types.ts';

const EDITABLE: readonly TrainingStyleStatus[] = [
  TrainingStyleStatus.Ready,
  TrainingStyleStatus.Saving,
  TrainingStyleStatus.Saved,
  TrainingStyleStatus.SaveFailed,
];

/**
 * The How I train screen: the person's saved style (or none), choosing another and saving it. A
 * style only shapes plans made after it; dislikes and safety exclusions always win, so the screen
 * says so. Nothing the person picks is logged.
 */
export function useTrainingStyle(options: UseTrainingStyleOptions) {
  const mediator = options.mediator ?? useMediator();

  const status = ref<TrainingStyleStatus>(TrainingStyleStatus.Loading);
  /** The chosen style, or `NO_STYLE`; the select's model. */
  const choice = ref<string>(NO_STYLE);
  const messageKey = ref<TrainingStyleMessageKey | undefined>();

  const saving = computed(() => status.value === TrainingStyleStatus.Saving);
  const editable = computed(() => EDITABLE.includes(status.value));

  function leaveIfSignedOut(error: unknown): boolean {
    if (!(error instanceof AppError && error.code === AppErrorCode.Unauthorized)) return false;
    options.onNavigate(ROUTE_WHEN_SIGNED_OUT);
    return true;
  }

  async function load() {
    status.value = TrainingStyleStatus.Loading;
    try {
      choice.value = (await mediator.send(getTrainingStyle())).style ?? NO_STYLE;
      status.value = TrainingStyleStatus.Ready;
    } catch (error) {
      if (leaveIfSignedOut(error)) return;
      status.value = TrainingStyleStatus.LoadFailed;
    }
  }

  function choose(value: string) {
    messageKey.value = undefined;
    choice.value = value;
    if (status.value === TrainingStyleStatus.Saved) status.value = TrainingStyleStatus.Ready;
  }

  async function save() {
    if (saving.value) return;
    messageKey.value = undefined;
    status.value = TrainingStyleStatus.Saving;
    try {
      const style = choice.value === NO_STYLE ? null : (choice.value as TrainingStyle);
      const saved = await mediator.send(saveTrainingStyle({ style }));
      choice.value = saved.style ?? NO_STYLE;
      status.value = TrainingStyleStatus.Saved;
    } catch (error) {
      if (leaveIfSignedOut(error)) return;
      messageKey.value = toMessageKey(
        error,
        TRAINING_STYLE_ERROR_KEYS,
        TrainingStyleMessageKey.Failed,
      );
      status.value = TrainingStyleStatus.SaveFailed;
    }
  }

  return { status, choice, messageKey, saving, editable, load, choose, save };
}
