import { AppError, AppErrorCode, getNutrition, saveFoodLikes } from '@stamina/app-core';
import { NutritionStatus } from '@stamina/contracts';
import { toLocalDate } from '@stamina/dates';
import { MAX_LIKED_FOODS } from '@stamina/domain';
import { computed, nextTick, ref } from 'vue';
import { useMediator } from '../../../mediator.ts';
import { toMessageKey } from '../../../utils/to-message-key.ts';
import { FOOD_LIKES_ERROR_KEYS, ROUTE_WHEN_SIGNED_OUT } from '../config.ts';
import { FoodLikesMessageKey } from '../enums/food-likes-message-key.ts';
import { FoodLikesStatus } from '../enums/food-likes-status.ts';
import type { UseFoodLikesOptions } from '../types.ts';
import { addDislike } from '../utils/add-dislike.ts';
import { DISLIKE_INPUT_ID, focusById } from '../utils/focus-unlock-field.ts';

const EDITABLE: readonly FoodLikesStatus[] = [
  FoodLikesStatus.Ready,
  FoodLikesStatus.Saving,
  FoodLikesStatus.Saved,
  FoodLikesStatus.SaveFailed,
];

/**
 * The Foods I like screen after Meals is unlocked: reads the list the Unlock Meals setup holds,
 * lets the person add and remove foods, and saves the whole list. Before the setup it says Meals
 * is locked (the list is asked there first) and while Nutrition is off it says so; neither shows
 * a list to edit. Nothing the person types is logged.
 */
export function useFoodLikes(options: UseFoodLikesOptions) {
  const mediator = options.mediator ?? useMediator();
  const now = options.now ?? (() => new Date());

  const status = ref(FoodLikesStatus.Loading);
  const likes = ref<string[]>([]);
  const text = ref('');
  const messageKey = ref<FoodLikesMessageKey | undefined>();
  const saving = computed(() => status.value === FoodLikesStatus.Saving);
  /** The list is shown and can be edited: ready, being saved, saved, or a save that failed. */
  const editable = computed(() => EDITABLE.includes(status.value));

  function leaveIfSignedOut(error: unknown): boolean {
    if (!(error instanceof AppError && error.code === AppErrorCode.Unauthorized)) return false;
    options.onNavigate(ROUTE_WHEN_SIGNED_OUT);
    return true;
  }

  async function load() {
    status.value = FoodLikesStatus.Loading;
    try {
      const state = await mediator.send(
        getNutrition(toLocalDate(now()), { storedIdeasOnly: true }),
      );
      if (state.status === NutritionStatus.Locked) status.value = FoodLikesStatus.Locked;
      else if (state.status === NutritionStatus.Off) status.value = FoodLikesStatus.Off;
      else {
        likes.value = [...(state.setup.likes ?? [])];
        status.value = FoodLikesStatus.Ready;
      }
    } catch (error) {
      if (leaveIfSignedOut(error)) return;
      status.value = FoodLikesStatus.LoadFailed;
    }
  }

  async function focusInput() {
    await nextTick();
    focusById(DISLIKE_INPUT_ID);
  }

  function edited() {
    messageKey.value = undefined;
    if (status.value === FoodLikesStatus.Saved) status.value = FoodLikesStatus.Ready;
  }

  function add() {
    edited();
    likes.value = addDislike(likes.value, text.value, MAX_LIKED_FOODS);
    text.value = '';
    if (likes.value.length >= MAX_LIKED_FOODS) void focusInput();
  }

  function remove(like: string) {
    edited();
    likes.value = likes.value.filter((item) => item !== like);
    void focusInput();
  }

  async function save() {
    if (saving.value) return;
    // A food typed but not added yet still counts.
    if (text.value.trim()) add();
    messageKey.value = undefined;
    status.value = FoodLikesStatus.Saving;
    try {
      const saved = await mediator.send(saveFoodLikes({ likes: likes.value }));
      likes.value = [...saved.likes];
      status.value = FoodLikesStatus.Saved;
    } catch (error) {
      if (leaveIfSignedOut(error)) return;
      messageKey.value = toMessageKey(error, FOOD_LIKES_ERROR_KEYS, FoodLikesMessageKey.Failed);
      status.value = FoodLikesStatus.SaveFailed;
    }
  }

  return { status, likes, text, messageKey, saving, editable, load, add, remove, save };
}
