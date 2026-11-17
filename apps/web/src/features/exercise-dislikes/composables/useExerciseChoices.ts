import { AppError, AppErrorCode, listExercises } from '@stamina/app-core';
import type { ExerciseChoice } from '@stamina/contracts';
import { computed, ref, shallowRef } from 'vue';
import { useMediator } from '../../../mediator.ts';
import { localizedName } from '../../program/index.ts';
import { ROUTE_WHEN_SIGNED_OUT } from '../config.ts';
import { ExerciseDislikesStatus } from '../enums/exercise-dislikes-status.ts';
import type { ExerciseOption, UseExerciseChoicesOptions } from '../types.ts';
import { filterExerciseOptions } from '../utils/filter-exercise-options.ts';

/**
 * The exercise library as a picker lists it: names in the person's language, sorted by name, and
 * narrowed by what is typed in the search. Read once from the server (online only). Nothing the
 * person types is logged.
 */
export function useExerciseChoices(options: UseExerciseChoicesOptions) {
  const mediator = options.mediator ?? useMediator();

  const status = ref(ExerciseDislikesStatus.Loading);
  const library = shallowRef<readonly ExerciseChoice[]>([]);
  const query = ref('');

  const all = computed<ExerciseOption[]>(() =>
    library.value
      .map((exercise) => ({ id: exercise.id, label: localizedName(exercise, options.locale()) }))
      .sort((a, b) => a.label.localeCompare(b.label)),
  );
  const visible = computed(() => filterExerciseOptions(all.value, query.value));

  async function load() {
    status.value = ExerciseDislikesStatus.Loading;
    try {
      library.value = await mediator.send(listExercises());
      status.value = ExerciseDislikesStatus.Ready;
    } catch (error) {
      if (error instanceof AppError && error.code === AppErrorCode.Unauthorized) {
        options.onNavigate(ROUTE_WHEN_SIGNED_OUT);
        return;
      }
      status.value = ExerciseDislikesStatus.LoadFailed;
    }
  }

  return { status, all, visible, query, load };
}
