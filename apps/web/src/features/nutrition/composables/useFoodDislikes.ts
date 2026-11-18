import { AppError, AppErrorCode, getNutrition, saveFoodDislikes } from '@stamina/app-core';
import { NutritionStatus } from '@stamina/contracts';
import { toLocalDate } from '@stamina/dates';
import { MAX_DISLIKES } from '@stamina/domain';
import { computed, nextTick, ref } from 'vue';
import { useMediator } from '../../../mediator.ts';
import { toMessageKey } from '../../../utils/to-message-key.ts';
import { FOOD_DISLIKES_ERROR_KEYS, ROUTE_WHEN_SIGNED_OUT } from '../config.ts';
import { FoodDislikesMessageKey } from '../enums/food-dislikes-message-key.ts';
import { FoodDislikesStatus } from '../enums/food-dislikes-status.ts';
import type { UseFoodDislikesOptions } from '../types.ts';
import { addDislike } from '../utils/add-dislike.ts';
import { DISLIKE_INPUT_ID, focusById } from '../utils/focus-unlock-field.ts';

const EDITABLE: readonly FoodDislikesStatus[] = [
  FoodDislikesStatus.Ready,
  FoodDislikesStatus.Saving,
  FoodDislikesStatus.Saved,
  FoodDislikesStatus.SaveFailed,
];

/**
 * The Foods I avoid screen after Meals is unlocked: reads the list the Unlock Meals setup holds,
 * lets the person add and remove foods, and saves the whole list. Before the setup it says Meals
 * is locked (the list is asked there first) and while Nutrition is off it says so; neither shows
 * a list to edit. Nothing the person types is logged.
 */
export function useFoodDislikes(options: UseFoodDislikesOptions) {
  const mediator = options.mediator ?? useMediator();
  const now = options.now ?? (() => new Date());

  const status = ref(FoodDislikesStatus.Loading);
  const dislikes = ref<string[]>([]);
  const text = ref('');
  const messageKey = ref<FoodDislikesMessageKey | undefined>();
  const saving = computed(() => status.value === FoodDislikesStatus.Saving);
  /** The list is shown and can be edited: ready, being saved, saved, or a save that failed. */
  const editable = computed(() => EDITABLE.includes(status.value));

  function leaveIfSignedOut(error: unknown): boolean {
    if (!(error instanceof AppError && error.code === AppErrorCode.Unauthorized)) return false;
    options.onNavigate(ROUTE_WHEN_SIGNED_OUT);
    return true;
  }

  async function load() {
    status.value = FoodDislikesStatus.Loading;
    try {
      const state = await mediator.send(
        getNutrition(toLocalDate(now()), { storedIdeasOnly: true }),
      );
      if (state.status === NutritionStatus.Locked) status.value = FoodDislikesStatus.Locked;
      else if (state.status === NutritionStatus.Off) status.value = FoodDislikesStatus.Off;
      else {
        dislikes.value = [...state.setup.dislikes];
        status.value = FoodDislikesStatus.Ready;
      }
    } catch (error) {
      if (leaveIfSignedOut(error)) return;
      status.value = FoodDislikesStatus.LoadFailed;
    }
  }

  async function focusInput() {
    await nextTick();
    focusById(DISLIKE_INPUT_ID);
  }

  function edited() {
    messageKey.value = undefined;
    if (status.value === FoodDislikesStatus.Saved) status.value = FoodDislikesStatus.Ready;
  }

  function add() {
    edited();
    dislikes.value = addDislike(dislikes.value, text.value);
    text.value = '';
    if (dislikes.value.length >= MAX_DISLIKES) void focusInput();
  }

  function remove(dislike: string) {
    edited();
    dislikes.value = dislikes.value.filter((item) => item !== dislike);
    void focusInput();
  }

  async function save() {
    if (saving.value) return;
    // A food typed but not added yet still counts.
    if (text.value.trim()) add();
    messageKey.value = undefined;
    status.value = FoodDislikesStatus.Saving;
    try {
      const saved = await mediator.send(saveFoodDislikes({ dislikes: dislikes.value }));
      dislikes.value = [...saved.dislikes];
      status.value = FoodDislikesStatus.Saved;
    } catch (error) {
      if (leaveIfSignedOut(error)) return;
      messageKey.value = toMessageKey(
        error,
        FOOD_DISLIKES_ERROR_KEYS,
        FoodDislikesMessageKey.Failed,
      );
      status.value = FoodDislikesStatus.SaveFailed;
    }
  }

  return { status, dislikes, text, messageKey, saving, editable, load, add, remove, save };
}
