import {
  anotherIdea as requestAnotherIdea,
  AppError,
  AppErrorCode,
  getNutrition,
  logMeal,
  logWater,
} from '@stamina/app-core';
import {
  AnotherIdeaRejection,
  AnotherIdeaStatus,
  NutritionStatus,
  type NutritionState,
} from '@stamina/contracts';
import { toLocalDate } from '@stamina/dates';
import type { MealLogStatus, WaterAmount } from '@stamina/domain';
import { newId } from '@stamina/ids';
import { ref, shallowRef } from 'vue';
import { useMediator } from '../../../mediator.ts';
import { toMessageKey } from '../../../utils/to-message-key.ts';
import { LOAD_ERROR_KEYS, ROUTE_WHEN_SIGNED_OUT } from '../config.ts';
import { NutritionLoadStatus } from '../enums/nutrition-load-status.ts';
import { NutritionMessageKey } from '../enums/nutrition-message-key.ts';
import { MealMessageKey } from '../enums/meal-message-key.ts';
import { AnotherIdeaMessageKey } from '../enums/another-idea-message-key.ts';
import { WaterMessageKey } from '../enums/water-message-key.ts';
import type { UseNutritionOptions } from '../types.ts';
import { minuteOfDay } from '../utils/minute-of-day.ts';
import { needsIdeaRead } from '../utils/needs-idea-read.ts';

/**
 * The day's nutrition, as the server worked it out: whether Meals is locked, off or ready, and
 * when ready the targets, the water so far and the meal slots. Read again after the setup is
 * saved or water is logged. Water is logged with an id made here, so a replay cannot count twice;
 * offline the log is kept on the phone and the day still shows it. Nothing about the person's
 * body or food is logged. A meal is logged the same way: one tap says ate it, something else or
 * skipped, kept on the phone offline, and the slot shows it at once.
 */
export function useNutrition(options: UseNutritionOptions) {
  const mediator = options.mediator ?? useMediator();
  const now = options.now ?? (() => new Date());
  const makeId = options.newId ?? newId;

  const status = ref(NutritionLoadStatus.Loading);
  const messageKey = ref<NutritionMessageKey | undefined>();
  const waterMessageKey = ref<WaterMessageKey | undefined>();
  const mealMessageKey = ref<MealMessageKey | undefined>();
  const anotherMessageKey = ref<AnotherIdeaMessageKey | undefined>();
  /** True while another idea is being asked for. */
  const anotherBusy = ref(false);
  /** Counts the ideas that landed, so a card can say so even when the dish is the same. */
  const anotherDone = ref(0);
  const nutrition = shallowRef<NutritionState | undefined>();
  /** The minute of the person's day at the last read, to pick the next meal. */
  const minute = ref(minuteOfDay(now()));

  function leaveIfSignedOut(error: unknown): boolean {
    if (!(error instanceof AppError && error.code === AppErrorCode.Unauthorized)) return false;
    options.onNavigate(ROUTE_WHEN_SIGNED_OUT);
    return true;
  }

  /** Counts the reads started; a result older than one already shown is not shown. */
  let latestRead = 0;
  let shownRead = 0;

  /**
   * Reads the day. A read with no ready day on screen (the first open, or just after Meals was
   * unlocked) asks for what the server has at once (stored ideas or the templates), so Meals never
   * waits on the AI; once that is shown, a second read asks for
   * the day's ideas and swaps them in when they land. Once something is shown, a read that fails
   * leaves it as it is.
   */
  async function load() {
    messageKey.value = undefined;
    minute.value = minuteOfDay(now());
    if (!nutrition.value) status.value = NutritionLoadStatus.Loading;
    // Nothing ready is on screen yet (a first open, or Meals was locked and has just been set up).
    const first = nutrition.value?.status !== NutritionStatus.Ready;
    const date = toLocalDate(now());
    const mine = (latestRead += 1);
    try {
      const state = await mediator.send(getNutrition(date, first ? { storedIdeasOnly: true } : {}));
      if (mine > shownRead) {
        shownRead = mine;
        nutrition.value = state;
      }
      status.value = NutritionLoadStatus.Ready;
      if (first && needsIdeaRead(state)) void fillIdeas(date);
    } catch (error) {
      if (leaveIfSignedOut(error)) return;
      if (nutrition.value) return;
      messageKey.value = toMessageKey(error, LOAD_ERROR_KEYS, NutritionMessageKey.Failed);
      status.value = NutritionLoadStatus.Failed;
    }
  }

  /**
   * The second read of a first open: asks for the day's ideas (the server makes them when they
   * are due) and shows them. A failure leaves the templates on screen. If a newer read was
   * shown while this one waited (a meal was logged), this answer is dropped and the day is read
   * once more, so the ideas it made still arrive.
   */
  async function fillIdeas(date: string) {
    const mine = (latestRead += 1);
    try {
      const state = await mediator.send(getNutrition(date));
      if (mine > shownRead) {
        shownRead = mine;
        nutrition.value = state;
        return;
      }
    } catch (error) {
      leaveIfSignedOut(error);
      return;
    }
    await load();
  }

  /** Adds a quick-log amount to today's water, shown at once and read again from the server. */
  async function addWater(amount: WaterAmount) {
    const current = nutrition.value;
    if (current?.status !== NutritionStatus.Ready) return;
    waterMessageKey.value = undefined;
    try {
      await mediator.send(logWater({ id: makeId(), ml: amount, date: toLocalDate(now()) }));
    } catch (error) {
      if (leaveIfSignedOut(error)) return;
      waterMessageKey.value = WaterMessageKey.Failed;
      return;
    }
    nutrition.value = { ...current, water: { ...current.water, ml: current.water.ml + amount } };
    await load();
  }

  /** Files a meal slot as ate it, something else or skipped, shown at once and read again. */
  async function addMeal(slotIndex: number, mealStatus: MealLogStatus) {
    const current = nutrition.value;
    if (current?.status !== NutritionStatus.Ready) return;
    const meal = current.meals[slotIndex];
    if (!meal) return;
    mealMessageKey.value = undefined;
    const date = toLocalDate(now());
    try {
      await mediator.send(
        logMeal({
          id: makeId(),
          date,
          slotIndex,
          status: mealStatus,
          ...(meal.idea ? { templateId: meal.idea.templateId } : {}),
        }),
      );
    } catch (error) {
      if (leaveIfSignedOut(error)) return;
      mealMessageKey.value = MealMessageKey.Failed;
      return;
    }
    nutrition.value = {
      ...current,
      meals: current.meals.map((entry, index) =>
        index === slotIndex ? { ...entry, status: mealStatus } : entry,
      ),
    };
    await load();
  }

  /**
   * Asks for another idea for one slot (never offline), then reads the day again so the card
   * shows it. A slot that is logged, or a day that is not ready, is left alone.
   */
  async function anotherIdea(slotIndex: number) {
    const current = nutrition.value;
    if (current?.status !== NutritionStatus.Ready || anotherBusy.value) return;
    anotherMessageKey.value = undefined;
    anotherBusy.value = true;
    try {
      const result = await mediator.send(
        requestAnotherIdea({ date: toLocalDate(now()), slotIndex }),
      );
      if (result.status !== AnotherIdeaStatus.Ok) {
        anotherMessageKey.value =
          result.reason === AnotherIdeaRejection.SlotLogged
            ? AnotherIdeaMessageKey.SlotLogged
            : AnotherIdeaMessageKey.Failed;
        if (result.reason === AnotherIdeaRejection.SlotLogged) await load();
        return;
      }
      await load();
      anotherDone.value += 1;
    } catch (error) {
      if (leaveIfSignedOut(error)) return;
      anotherMessageKey.value =
        error instanceof AppError && error.code === AppErrorCode.Offline
          ? AnotherIdeaMessageKey.Offline
          : AnotherIdeaMessageKey.Failed;
    } finally {
      anotherBusy.value = false;
    }
  }

  return {
    status,
    messageKey,
    waterMessageKey,
    mealMessageKey,
    anotherMessageKey,
    anotherBusy,
    anotherDone,
    nutrition,
    minute,
    load,
    addWater,
    addMeal,
    anotherIdea,
  };
}
