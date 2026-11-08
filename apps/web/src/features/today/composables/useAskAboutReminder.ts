import { ref } from 'vue';

/**
 * Whether Today shows the one-time "Want a daily reminder?" question. It does once the person has
 * a Check-in (found when Today opened, or just sent), so a reload before answering does not lose
 * it; `ReminderPromptContainer` itself stays hidden when a reminder exists or "Not now" was chosen.
 */
export function useAskAboutReminder() {
  const asking = ref(false);

  function checkinExists() {
    asking.value = true;
  }

  return { asking, checkinExists };
}
