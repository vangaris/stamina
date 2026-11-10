import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { toNpsOptions } from '../utils/to-nps-options.ts';
import { toPayOptions } from '../utils/to-pay-options.ts';

/** The chips of the week-4 questions: the pay chips in the active language, and the 0 to 10 scores. */
export function useWeek4Options() {
  const { t } = useI18n();
  return { payOptions: computed(() => toPayOptions(t)), npsOptions: toNpsOptions() };
}
