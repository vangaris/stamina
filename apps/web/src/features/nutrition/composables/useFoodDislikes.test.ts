import { AppError, AppErrorCode, RequestType } from '@stamina/app-core';
import { MAX_DISLIKES } from '@stamina/domain';
import { describe, expect, it, vi } from 'vitest';
import { RoutePath } from '../../../enums/route-path.ts';
import { FoodDislikesMessageKey } from '../enums/food-dislikes-message-key.ts';
import { FoodDislikesStatus } from '../enums/food-dislikes-status.ts';
import { createMockMediator, LOCAL_NOW } from '../testing/create-mock-mediator.ts';
import { LOCKED, makeReadyNutrition } from '../testing/make-ready-nutrition.ts';
import { useFoodDislikes } from './useFoodDislikes.ts';

function setup(dislikes: string[] = ['olives']) {
  const mock = createMockMediator();
  const base = makeReadyNutrition();
  mock.state.nutrition = { ...base, setup: { ...base.setup, dislikes } };
  const onNavigate = vi.fn();
  const flow = useFoodDislikes({ onNavigate, mediator: mock.mediator, now: () => LOCAL_NOW });
  return { flow, ...mock, onNavigate };
}

describe('useFoodDislikes', () => {
  it('shows the list the setup holds, read for the person’s own date', async () => {
    const { flow, dates } = setup(['olives', 'okra']);

    await flow.load();

    expect(flow.status.value).toBe(FoodDislikesStatus.Ready);
    expect(flow.dislikes.value).toEqual(['olives', 'okra']);
    expect(dates).toEqual(['2026-11-07']);
  });

  it('says Meals is locked, with no list, before the setup', async () => {
    const { flow, state } = setup();
    state.nutrition = LOCKED;

    await flow.load();

    expect(flow.status.value).toBe(FoodDislikesStatus.Locked);
  });

  it('says it could not read Meals, and tries again on load', async () => {
    const { flow, state } = setup();
    state.nutritionError = new Error('down');
    await flow.load();
    expect(flow.status.value).toBe(FoodDislikesStatus.LoadFailed);

    state.nutritionError = undefined;
    await flow.load();
    expect(flow.status.value).toBe(FoodDislikesStatus.Ready);
  });

  it('adds trimmed foods once, removes one, and keeps to the limit', async () => {
    const { flow } = setup([]);
    await flow.load();

    flow.text.value = '  okra ';
    flow.add();
    flow.text.value = 'OKRA';
    flow.add();
    expect(flow.dislikes.value).toEqual(['okra']);
    expect(flow.text.value).toBe('');

    flow.remove('okra');
    expect(flow.dislikes.value).toEqual([]);

    for (let i = 0; i <= MAX_DISLIKES; i++) {
      flow.text.value = `food ${i}`;
      flow.add();
    }
    expect(flow.dislikes.value).toHaveLength(MAX_DISLIKES);
  });

  it('saves the whole list, counting a food typed but not added', async () => {
    const { flow, dislikeSaves } = setup(['olives']);
    await flow.load();
    flow.text.value = 'okra';

    await flow.save();

    expect(dislikeSaves).toEqual([{ dislikes: ['olives', 'okra'] }]);
    expect(flow.status.value).toBe(FoodDislikesStatus.Saved);
    flow.remove('olives');
    expect(flow.status.value).toBe(FoodDislikesStatus.Ready);
  });

  it('says why a save failed and keeps the list for another try', async () => {
    const { flow, state, requests } = setup();
    await flow.load();
    flow.remove('olives');

    state.dislikesError = new AppError(AppErrorCode.Offline);
    await flow.save();
    expect(flow.status.value).toBe(FoodDislikesStatus.SaveFailed);
    expect(flow.messageKey.value).toBe(FoodDislikesMessageKey.Offline);
    expect(flow.dislikes.value).toEqual([]);

    state.dislikesError = new Error('boom');
    await flow.save();
    expect(flow.messageKey.value).toBe(FoodDislikesMessageKey.Failed);
    expect(requests.filter(({ type }) => type === RequestType.SaveFoodDislikes)).toHaveLength(2);
  });

  it('goes to sign-in when the session has ended', async () => {
    const { flow, state, onNavigate } = setup();
    await flow.load();
    state.dislikesError = new AppError(AppErrorCode.Unauthorized);

    await flow.save();

    expect(onNavigate).toHaveBeenCalledWith(RoutePath.Start);
  });
});
