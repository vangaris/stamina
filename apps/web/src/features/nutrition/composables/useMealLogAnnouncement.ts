import { nextTick, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import type { MealView } from '../types.ts';
import { findNewlyLoggedMeal } from '../utils/find-newly-logged-meal.ts';

/**
 * What a polite status region reads out once a meal was logged: what was logged, and that every
 * meal of the day is now logged when that is so. A screen-reader user gets the same confirmation
 * a sighted person gets from the slide changing. Statuses that arrive with the first reading of
 * the day are not announced, only changes after it.
 */
export function useMealLogAnnouncement(
  meals: () => readonly MealView[],
  announce: (text: string) => void,
) {
  const { t } = useI18n();
  let seen = meals();

  watch(meals, async (now) => {
    const before = seen;
    seen = now;
    const logged = findNewlyLoggedMeal(before, now);
    if (!logged) return;
    const allLogged = now.length > 0 && now.every(({ status }) => status !== null);
    const name = logged.title ?? t(`today.meal.slot.${logged.slot}`);
    // Cleared first so the same words twice in a row are read out twice.
    announce('');
    await nextTick();
    const status = t(`meals.meal.status.${logged.status}`);
    announce(
      allLogged
        ? t('meals.meal.day.announcedAllLogged', { status, meal: name })
        : t('meals.meal.day.announced', { status, meal: name }),
    );
  });
}
