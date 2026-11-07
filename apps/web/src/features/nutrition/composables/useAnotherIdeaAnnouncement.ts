import { nextTick, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import type { MealView } from '../types.ts';
import { toAnotherIdeaAnnouncementKey } from '../utils/to-another-idea-announcement-key.ts';

/**
 * What a polite status region reads out once another idea has landed for the slot just asked
 * about: the new dish, or that it is the same one. `done` changes after each successful ask.
 */
export function useAnotherIdeaAnnouncement(
  done: () => number,
  findMeal: (index: number) => MealView | undefined,
  announce: (text: string) => void,
) {
  const { t } = useI18n();
  let asked: { index: number; title: string | undefined } | undefined;

  function ask(meal: MealView) {
    asked = { index: meal.index, title: meal.title };
  }

  function clear() {
    asked = undefined;
  }

  watch(done, async () => {
    const request = asked;
    asked = undefined;
    const meal = request ? findMeal(request.index) : undefined;
    if (!request || !meal) return;
    // Cleared first so the same words twice in a row are read out twice.
    announce('');
    await nextTick();
    announce(
      t(toAnotherIdeaAnnouncementKey(request.title, meal.title), {
        meal: t(`today.meal.slot.${meal.slot}`),
        next: meal.title ?? t(`today.meal.slot.${meal.slot}`),
      }),
    );
  });

  return { ask, clear };
}
