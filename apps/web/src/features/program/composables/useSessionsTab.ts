import type { ProgramSession } from '@stamina/contracts';
import { computed, ref } from 'vue';
import type { UseProgramOptions } from '../types.ts';
import { ProgramPhase } from '../enums/program-phase.ts';
import { firstOpenIndex } from '../utils/first-open-index.ts';
import { useWeekView } from './useWeekView.ts';

/**
 * The Session tab: the week's Sessions in date order, and the slide to show first (the first one
 * not done). Reads the stored week like the week view and never creates a Program.
 */
export function useSessionsTab(options: UseProgramOptions) {
  const week = useWeekView(options);
  const index = ref(0);
  /** True once `index` holds the start slide; the screen is not Ready before that. */
  const positioned = ref(false);
  const phase = computed(() =>
    week.phase.value === ProgramPhase.Ready && !positioned.value
      ? ProgramPhase.Loading
      : week.phase.value,
  );

  const sessions = computed<ProgramSession[]>(() =>
    week.days.value.flatMap(({ session }) => (session ? [session] : [])),
  );

  async function load() {
    positioned.value = false;
    await week.load();
    // The start index is set before the phase turns Ready, so the carousel mounts on it.
    if (week.phase.value === ProgramPhase.Ready) {
      index.value = firstOpenIndex(sessions.value, week.progress.value);
    }
    positioned.value = true;
  }

  return {
    phase,
    messageKey: week.messageKey,
    progress: week.progress,
    program: week.program,
    sessions,
    index,
    load,
  };
}
