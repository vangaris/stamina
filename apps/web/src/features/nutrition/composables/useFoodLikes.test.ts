import { AppError, AppErrorCode, RequestType } from '@stamina/app-core';
import { MAX_LIKED_FOODS } from '@stamina/domain';
import { describe, expect, it, vi } from 'vitest';
import { RoutePath } from '../../../enums/route-path.ts';
import { FoodLikesMessageKey } from '../enums/food-likes-message-key.ts';
import { FoodLikesStatus } from '../enums/food-likes-status.ts';
import { createMockMediator, LOCAL_NOW } from '../testing/create-mock-mediator.ts';
import { LOCKED, makeReadyNutrition } from '../testing/make-ready-nutrition.ts';
import { useFoodLikes } from './useFoodLikes.ts';

function setup(likes: string[] = ['olives']) {
  const mock = createMockMediator();
  const base = makeReadyNutrition();
  mock.state.nutrition = { ...base, setup: { ...base.setup, likes } };
  const onNavigate = vi.fn();
  const flow = useFoodLikes({ onNavigate, mediator: mock.mediator, now: () => LOCAL_NOW });
  return { flow, ...mock, onNavigate };
}

describe('useFoodLikes', () => {
  it('shows the list the setup holds, read for the person’s own date', async () => {
    const { flow, dates } = setup(['olives', 'okra']);

    await flow.load();

    expect(flow.status.value).toBe(FoodLikesStatus.Ready);
    expect(flow.likes.value).toEqual(['olives', 'okra']);
    expect(dates).toEqual(['2026-11-07']);
  });

  it('says Meals is locked, with no list, before the setup', async () => {
    const { flow, state } = setup();
    state.nutrition = LOCKED;

    await flow.load();

    expect(flow.status.value).toBe(FoodLikesStatus.Locked);
  });

  it('says it could not read Meals, and tries again on load', async () => {
    const { flow, state } = setup();
    state.nutritionError = new Error('down');
    await flow.load();
    expect(flow.status.value).toBe(FoodLikesStatus.LoadFailed);

    state.nutritionError = undefined;
    await flow.load();
    expect(flow.status.value).toBe(FoodLikesStatus.Ready);
  });

  it('adds trimmed foods once, removes one, and keeps to the limit', async () => {
    const { flow } = setup([]);
    await flow.load();

    flow.text.value = '  okra ';
    flow.add();
    flow.text.value = 'OKRA';
    flow.add();
    expect(flow.likes.value).toEqual(['okra']);
    expect(flow.text.value).toBe('');

    flow.remove('okra');
    expect(flow.likes.value).toEqual([]);

    for (let i = 0; i <= MAX_LIKED_FOODS; i++) {
      flow.text.value = `food ${i}`;
      flow.add();
    }
    expect(flow.likes.value).toHaveLength(MAX_LIKED_FOODS);
  });

  it('saves the whole list, counting a food typed but not added', async () => {
    const { flow, likeSaves } = setup(['olives']);
    await flow.load();
    flow.text.value = 'okra';

    await flow.save();

    expect(likeSaves).toEqual([{ likes: ['olives', 'okra'] }]);
    expect(flow.status.value).toBe(FoodLikesStatus.Saved);
    flow.remove('olives');
    expect(flow.status.value).toBe(FoodLikesStatus.Ready);
  });

  it('says why a save failed and keeps the list for another try', async () => {
    const { flow, state, requests } = setup();
    await flow.load();
    flow.remove('olives');

    state.likesError = new AppError(AppErrorCode.Offline);
    await flow.save();
    expect(flow.status.value).toBe(FoodLikesStatus.SaveFailed);
    expect(flow.messageKey.value).toBe(FoodLikesMessageKey.Offline);
    expect(flow.likes.value).toEqual([]);

    state.likesError = new Error('boom');
    await flow.save();
    expect(flow.messageKey.value).toBe(FoodLikesMessageKey.Failed);
    expect(requests.filter(({ type }) => type === RequestType.SaveFoodLikes)).toHaveLength(2);
  });

  it('goes to sign-in when the session has ended', async () => {
    const { flow, state, onNavigate } = setup();
    await flow.load();
    state.likesError = new AppError(AppErrorCode.Unauthorized);

    await flow.save();

    expect(onNavigate).toHaveBeenCalledWith(RoutePath.Start);
  });
});
