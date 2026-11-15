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

  const sessions = computed<ProgramSession[]>(() =>
    week.days.value.flatMap(({ session }) => (session ? [session] : [])),
  );

  async function load() {
    await week.load();
    if (week.phase.value === ProgramPhase.Ready) {
      index.value = firstOpenIndex(sessions.value, week.progress.value);
    }
  }

  return {
    phase: week.phase,
    messageKey: week.messageKey,
    progress: week.progress,
    program: week.program,
    sessions,
    index,
    load,
  };
}
