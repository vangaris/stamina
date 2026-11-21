import {
  AppError,
  AppErrorCode,
  RequestType,
  type Mediator,
  type Request,
} from '@stamina/app-core';
import { TrainingStyle } from '@stamina/domain';
import { describe, expect, it, vi } from 'vitest';
import { RoutePath } from '../../../enums/route-path.ts';
import { NO_STYLE } from '../config.ts';
import { TrainingStyleMessageKey } from '../enums/training-style-message-key.ts';
import { TrainingStyleStatus } from '../enums/training-style-status.ts';
import { useTrainingStyle } from './useTrainingStyle.ts';

function setup(saved: TrainingStyle | null = null) {
  const state = {
    saved,
    readError: undefined as Error | undefined,
    saveError: undefined as Error | undefined,
  };
  const sent: Request[] = [];
  const mediator = {
    send: async (request: Request) => {
      sent.push(request);
      switch (request.type) {
        case RequestType.GetTrainingStyle:
          if (state.readError) throw state.readError;
          return { style: state.saved };
        case RequestType.SaveTrainingStyle:
          if (state.saveError) throw state.saveError;
          state.saved = (
            request as unknown as { choice: { style: TrainingStyle | null } }
          ).choice.style;
          return { style: state.saved };
        default:
          throw new Error(`unexpected ${request.type}`);
      }
    },
  } as Mediator;
  const onNavigate = vi.fn();
  return { flow: useTrainingStyle({ onNavigate, mediator }), state, sent, onNavigate };
}

describe('useTrainingStyle', () => {
  it('shows the saved style, or none', async () => {
    const { flow } = setup(TrainingStyle.Hyrox);
    await flow.load();
    expect(flow.status.value).toBe(TrainingStyleStatus.Ready);
    expect(flow.choice.value).toBe(TrainingStyle.Hyrox);

    const none = setup();
    await none.flow.load();
    expect(none.flow.choice.value).toBe(NO_STYLE);
  });

  it('saves a choice, and clears it with none', async () => {
    const { flow, state } = setup();
    await flow.load();

    flow.choose(TrainingStyle.Calisthenics);
    await flow.save();
    expect(state.saved).toBe(TrainingStyle.Calisthenics);
    expect(flow.status.value).toBe(TrainingStyleStatus.Saved);

    flow.choose(NO_STYLE);
    expect(flow.status.value).toBe(TrainingStyleStatus.Ready);
    await flow.save();
    expect(state.saved).toBeNull();
  });

  it('says it could not load, and tries again', async () => {
    const { flow, state } = setup();
    state.readError = new Error('boom');
    await flow.load();
    expect(flow.status.value).toBe(TrainingStyleStatus.LoadFailed);

    state.readError = undefined;
    await flow.load();
    expect(flow.status.value).toBe(TrainingStyleStatus.Ready);
  });

  it('names an offline save and any other failure', async () => {
    const { flow, state } = setup();
    await flow.load();
    flow.choose(TrainingStyle.CrossFit);

    state.saveError = new AppError(AppErrorCode.Offline);
    await flow.save();
    expect(flow.messageKey.value).toBe(TrainingStyleMessageKey.Offline);
    expect(flow.status.value).toBe(TrainingStyleStatus.SaveFailed);

    state.saveError = new Error('boom');
    await flow.save();
    expect(flow.messageKey.value).toBe(TrainingStyleMessageKey.Failed);
  });

  it('sends a signed-out person to the start', async () => {
    const { flow, state, onNavigate } = setup();
    state.readError = new AppError(AppErrorCode.Unauthorized);
    await flow.load();
    expect(onNavigate).toHaveBeenCalledWith(RoutePath.Start);
  });
});
