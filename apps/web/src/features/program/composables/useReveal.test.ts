import { ApiError, ProgramRejection, RecordStatus } from '@stamina/contracts';
import { Need, ScreeningQuestion } from '@stamina/domain';
import { describe, expect, it, vi } from 'vitest';
import { RoutePath } from '../../../enums/route-path.ts';
import type { DeviceHost } from '../../reminders/index.ts';
import { ProgramMessageKey } from '../enums/program-message-key.ts';
import { ProgramPhase } from '../enums/program-phase.ts';
import {
  profileAnswers,
  setupProgram,
  type SetupProgramOptions,
} from '../testing/setup-program.ts';
import { useReveal } from './useReveal.ts';

/** A phone's browser, as far as the reveal asks: who it is and whether the app is installed. */
function makeDevice(userAgent: string, standalone = false): DeviceHost {
  return {
    navigator: { userAgent, maxTouchPoints: 0, standalone },
    matchMedia: () => ({ matches: false }),
  };
}

const ANDROID = makeDevice(
  'Mozilla/5.0 (Linux; Android 15; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36',
);
const IPHONE_USER_AGENT =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1';

async function setup(options: SetupProgramOptions = {}, device: DeviceHost = ANDROID) {
  const { mediator, services } = await setupProgram(options);
  const onNavigate = vi.fn();
  return { flow: useReveal({ onNavigate, mediator, device }), onNavigate, services };
}

describe('useReveal', () => {
  it('creates the Program and shows its first week', async () => {
    const { flow } = await setup();

    await flow.load();

    expect(flow.phase.value).toBe(ProgramPhase.Ready);
    expect(flow.program.value?.sessions).toHaveLength(3);
  });

  it('shows the same week when reloaded', async () => {
    const { flow, services } = await setup();
    await flow.load();
    const first = flow.program.value;

    await flow.load();

    expect(flow.program.value).toEqual(first);
    expect(await services.api.getProgram()).toEqual(first);
  });

  it('sends a referred person to the Referred screen', async () => {
    const { flow, onNavigate } = await setup({ screeningYes: [ScreeningQuestion.HeartCondition] });

    await flow.load();

    expect(onNavigate).toHaveBeenCalledWith(RoutePath.Referred);
  });

  it('sends a person whose training is paused to the paused screen', async () => {
    const { flow, onNavigate } = await setup({
      api: () => ({
        createProgram: async () => ({
          status: RecordStatus.Rejected,
          reason: ProgramRejection.Paused,
        }),
      }),
    });

    await flow.load();

    expect(onNavigate).toHaveBeenCalledWith(RoutePath.Paused);
  });

  it('explains a food-only profile calmly', async () => {
    const { flow } = await setup({
      answers: profileAnswers({ needs: Need.Food, trainingWeek: undefined }),
    });

    await flow.load();

    expect(flow.phase.value).toBe(ProgramPhase.Unavailable);
    expect(flow.messageKey.value).toBe(ProgramMessageKey.NoTrainingWeek);
  });

  it('explains a person who has not finished the Screening', async () => {
    const { flow } = await setup({ screeningYes: null });

    await flow.load();

    expect(flow.messageKey.value).toBe(ProgramMessageKey.NotReady);
  });

  it('explains a library that cannot fill every slot', async () => {
    const { flow } = await setup({
      api: () => ({
        createProgram: async () => ({
          status: RecordStatus.Rejected,
          reason: ProgramRejection.NoExercises,
        }),
      }),
    });

    await flow.load();

    expect(flow.messageKey.value).toBe(ProgramMessageKey.NoExercises);
  });

  it('shows a retry when the request fails, and the start screen when signed out', async () => {
    const failing = await setup({
      api: () => ({
        createProgram: async () => {
          throw new ApiError(500);
        },
      }),
    });
    await failing.flow.load();
    expect(failing.flow.phase.value).toBe(ProgramPhase.Failed);
    expect(failing.flow.messageKey.value).toBe(ProgramMessageKey.Unknown);

    const signedOut = await setup({ signedIn: false });
    await signedOut.flow.load();
    expect(signedOut.onNavigate).toHaveBeenCalledWith(RoutePath.Start);
  });

  it('continues to Today', async () => {
    const { flow, onNavigate } = await setup();

    flow.continueOn();

    expect(onNavigate).toHaveBeenCalledWith(RoutePath.Calendar);
  });

  it('continues to the install guide on an iPhone in a browser tab', async () => {
    const { flow, onNavigate } = await setup({}, makeDevice(IPHONE_USER_AGENT));

    flow.continueOn();

    expect(onNavigate).toHaveBeenCalledWith(RoutePath.InstallGuide);
  });

  it('continues to Today on an iPhone that already runs the app from the Home Screen', async () => {
    const { flow, onNavigate } = await setup({}, makeDevice(IPHONE_USER_AGENT, true));

    flow.continueOn();

    expect(onNavigate).toHaveBeenCalledWith(RoutePath.Calendar);
  });
});
