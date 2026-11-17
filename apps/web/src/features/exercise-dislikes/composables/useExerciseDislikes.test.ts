import {
  AppError,
  AppErrorCode,
  RequestType,
  type Mediator,
  type Request,
} from '@stamina/app-core';
import type { ExerciseChoice } from '@stamina/contracts';
import { MAX_EXERCISE_DISLIKES } from '@stamina/domain';
import { Locale } from '@stamina/i18n';
import { describe, expect, it, vi } from 'vitest';
import { RoutePath } from '../../../enums/route-path.ts';
import { ExerciseDislikesMessageKey } from '../enums/exercise-dislikes-message-key.ts';
import { ExerciseDislikesStatus } from '../enums/exercise-dislikes-status.ts';
import { useExerciseDislikes } from './useExerciseDislikes.ts';

const LIBRARY: ExerciseChoice[] = [
  { id: 'split-squat', name: { en: 'Split squat', el: null } },
  { id: 'goblet-squat', name: { en: 'Goblet squat', el: 'Καθίσματα goblet' } },
  { id: 'push-up', name: { en: 'Push-up', el: null } },
];

function setup(saved: string[] = []) {
  const state = {
    saved,
    listError: undefined as Error | undefined,
    readError: undefined as Error | undefined,
    saveError: undefined as Error | undefined,
    locale: Locale.En,
  };
  const sent: Request[] = [];
  const mediator = {
    send: async (request: Request) => {
      sent.push(request);
      switch (request.type) {
        case RequestType.ListExercises:
          if (state.listError) throw state.listError;
          return LIBRARY;
        case RequestType.GetExerciseDislikes:
          if (state.readError) throw state.readError;
          return { exerciseIds: state.saved };
        case RequestType.SaveExerciseDislikes: {
          if (state.saveError) throw state.saveError;
          const { exerciseIds } = (request as unknown as { dislikes: { exerciseIds: string[] } })
            .dislikes;
          state.saved = [...exerciseIds].sort();
          return { exerciseIds: state.saved };
        }
        default:
          throw new Error(`unexpected ${request.type}`);
      }
    },
  } as Mediator;
  const onNavigate = vi.fn();
  const flow = useExerciseDislikes({ onNavigate, mediator, locale: () => state.locale });
  return { flow, state, sent, onNavigate };
}

describe('useExerciseDislikes', () => {
  it('lists the library by name and shows what is saved', async () => {
    const { flow } = setup(['push-up']);

    await flow.load();

    expect(flow.status.value).toBe(ExerciseDislikesStatus.Ready);
    expect(flow.visible.value.map(({ label }) => label)).toEqual([
      'Goblet squat',
      'Push-up',
      'Split squat',
    ]);
    expect(flow.selected.value).toEqual(['push-up']);
  });

  it('names exercises in Greek when it has a Greek name, and narrows by the search', async () => {
    const { flow, state } = setup();
    state.locale = Locale.El;
    await flow.load();

    flow.query.value = 'καθισματα';

    expect(flow.visible.value).toEqual([{ id: 'goblet-squat', label: 'Καθίσματα goblet' }]);
  });

  it('ticks and unticks, stops at the limit, and saves the whole list', async () => {
    const { flow, state } = setup();
    await flow.load();

    flow.toggle('push-up');
    flow.toggle('split-squat');
    flow.toggle('push-up');
    await flow.save();

    expect(state.saved).toEqual(['split-squat']);
    expect(flow.status.value).toBe(ExerciseDislikesStatus.Saved);
    flow.toggle('goblet-squat');
    expect(flow.status.value).toBe(ExerciseDislikesStatus.Ready);
    expect(flow.full.value).toBe(MAX_EXERCISE_DISLIKES <= 2);
  });

  it('says it could not read the library or the list, and tries again on load', async () => {
    const { flow, state } = setup();
    state.listError = new Error('down');
    await flow.load();
    expect(flow.status.value).toBe(ExerciseDislikesStatus.LoadFailed);

    state.listError = undefined;
    state.readError = new Error('down');
    await flow.load();
    expect(flow.status.value).toBe(ExerciseDislikesStatus.LoadFailed);

    state.readError = undefined;
    await flow.load();
    expect(flow.status.value).toBe(ExerciseDislikesStatus.Ready);
  });

  it('says why a save failed and keeps the ticks for another try', async () => {
    const { flow, state } = setup();
    await flow.load();
    flow.toggle('push-up');

    state.saveError = new AppError(AppErrorCode.Offline);
    await flow.save();
    expect(flow.status.value).toBe(ExerciseDislikesStatus.SaveFailed);
    expect(flow.messageKey.value).toBe(ExerciseDislikesMessageKey.Offline);
    expect(flow.selected.value).toEqual(['push-up']);

    state.saveError = new Error('boom');
    await flow.save();
    expect(flow.messageKey.value).toBe(ExerciseDislikesMessageKey.Failed);
  });

  it('goes to the start screen when the session has ended', async () => {
    const { flow, state, onNavigate } = setup();
    state.listError = new AppError(AppErrorCode.Unauthorized);

    await flow.load();

    expect(onNavigate).toHaveBeenCalledWith(RoutePath.Start);
  });
});
