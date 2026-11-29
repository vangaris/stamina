import {
  AppError,
  AppErrorCode,
  createAppMediator,
  createServices,
  FAKE_INVITE,
  ServicesMode,
  type Services,
} from '@stamina/app-core';
import { ProfileRejection, SaveProfileStatus, SportKind, type ApiClient } from '@stamina/contracts';
import { Goal, Intensity, LaunchSport, Need, TrainingStyle, Weekday } from '@stamina/domain';
import { Locale } from '@stamina/i18n';
import { describe, expect, it, vi } from 'vitest';
import type { PendingPicksStore } from '../../exercise-dislikes/index.ts';
import { OnboardingExit } from '../enums/onboarding-exit.ts';
import { OnboardingMessageKey } from '../enums/onboarding-message-key.ts';
import { OnboardingPhase } from '../enums/onboarding-phase.ts';
import { OnboardingStep } from '../enums/onboarding-step.ts';
import type { DraftUpdate } from '../types.ts';
import { useOnboarding } from './useOnboarding.ts';

const NOW = 2026;
const EMAIL = 'ada@example.com';
const FAKE_CODE = '424242';

/** A store the tests can look into, standing in for `sessionStorage`. */
function memoryPendingPicks() {
  let held: string[] = [];
  const store: PendingPicksStore = {
    read: () => held,
    save: (ids) => void (held = [...ids]),
    clear: () => void (held = []),
  };
  return { store, held: () => held };
}

/** The real mediator over the in-memory services, signed in and holding a valid invite by default. */
async function setup({
  signedIn = true,
  invite = true,
  api,
  languages = ['en-GB'],
  pendingPicks,
}: {
  signedIn?: boolean;
  invite?: boolean;
  /** Replaces some API calls; receives the fake API of the same services, to delegate to. */
  api?: (base: ApiClient) => Partial<ApiClient>;
  languages?: string[];
  pendingPicks?: PendingPicksStore;
} = {}) {
  const services: Services = createServices({ mode: ServicesMode.Test });
  if (api) services.api = { ...services.api, ...api(services.api) };
  if (signedIn) await services.auth.verifyEmailCode(EMAIL, FAKE_CODE);
  if (invite) services.inviteStorage.save(FAKE_INVITE.validCode);
  const mediator = createAppMediator({
    services,
    stores: {
      health: { set: () => undefined },
      session: { set: () => undefined },
    },
  });
  const onExit = vi.fn();
  const applyLocale = vi.fn();
  const flow = useOnboarding({
    onExit,
    mediator,
    currentYear: NOW,
    languages,
    applyLocale,
    pendingPicks: pendingPicks ?? memoryPendingPicks().store,
  });
  return { flow, onExit, applyLocale, services };
}

type Flow = Awaited<ReturnType<typeof setup>>['flow'];

const set = (flow: Flow, ...changes: DraftUpdate[]) => changes.forEach((c) => flow.update(c));

const answerAbout = (
  flow: Flow,
  overrides: { birthYear?: string; country?: string; needs?: Need } = {},
) =>
  set(
    flow,
    { field: 'needs', value: overrides.needs ?? Need.Both },
    { field: 'birthYear', value: overrides.birthYear ?? '1990' },
    { field: 'country', value: overrides.country ?? 'GR' },
  );

const answerSport = (flow: Flow) => set(flow, { field: 'sport', value: LaunchSport.Kitesurfing });

const answerPlay = (flow: Flow) =>
  set(
    flow,
    { field: 'playDays', value: [Weekday.Sat] },
    { field: 'playIntensity', value: Intensity.Hard },
  );

const answerWeek = (flow: Flow) =>
  set(
    flow,
    { field: 'sessionMinutes', value: 45 },
    { field: 'availableDays', value: [Weekday.Mon, Weekday.Wed, Weekday.Fri] },
  );

/**
 * Walks every screen with valid answers, up to (not including) the last Continue. With
 * `throughWeek` false it stops on the training week with its answers filled in.
 */
async function reachLastScreen(flow: Flow, needs = Need.Both, throughWeek = true) {
  answerAbout(flow, { needs });
  await flow.next();
  answerSport(flow);
  await flow.next();
  answerPlay(flow);
  await flow.next();
  flow.update({ field: 'goal', value: Goal.SportPerformance });
  await flow.next();
  if (needs === Need.Food) return;
  answerWeek(flow);
  if (!throughWeek) return;
  await flow.next();
  // The training style is skippable: Continue with nothing picked.
  await flow.next();
}

describe('useOnboarding: arriving', () => {
  it('shows the screens to a signed-in person with an invite and no profile yet', async () => {
    const { flow, onExit } = await setup();

    await flow.load();

    expect(flow.phase.value).toBe(OnboardingPhase.Ready);
    expect(onExit).not.toHaveBeenCalled();
  });

  it('sends a signed-out person back to the start', async () => {
    const { flow, onExit } = await setup({ signedIn: false });

    await flow.load();

    expect(onExit).toHaveBeenCalledWith(OnboardingExit.SignedOut);
  });

  it('asks for an invite when none is remembered', async () => {
    const { flow, onExit } = await setup({ invite: false });

    await flow.load();

    expect(onExit).toHaveBeenCalledWith(OnboardingExit.InviteNeeded);
  });

  it('skips the screens for someone who already has a profile', async () => {
    const { flow, onExit } = await setup();
    await flow.load();
    await reachLastScreen(flow);
    await flow.next();
    onExit.mockClear();

    await flow.load();

    expect(onExit).toHaveBeenCalledWith(OnboardingExit.ProfileExists);
  });

  it('offers a retry when the details cannot be loaded', async () => {
    const { flow, onExit } = await setup({
      api: () => ({
        getProfile: async () => {
          throw new TypeError('Failed to fetch');
        },
      }),
    });

    await flow.load();

    expect(flow.phase.value).toBe(OnboardingPhase.Failed);
    expect(onExit).not.toHaveBeenCalled();
  });

  it('pre-fills language and units from the device', async () => {
    const { flow } = await setup({ languages: ['el-GR'] });

    expect(flow.draft.value).toMatchObject({ locale: Locale.El, units: 'metric' });
  });

  it('switches the app language when another is picked', async () => {
    const { flow, applyLocale } = await setup();

    flow.update({ field: 'locale', value: Locale.El });

    expect(flow.draft.value.locale).toBe(Locale.El);
    expect(applyLocale).toHaveBeenCalledWith(Locale.El);
  });
});

describe('useOnboarding: about you', () => {
  it('names what is missing and stays on the screen', async () => {
    const { flow } = await setup();

    await flow.next();

    expect(flow.step.value).toBe(OnboardingStep.About);
    expect(flow.errors.value).toEqual({
      needs: OnboardingMessageKey.Needs,
      birthYear: OnboardingMessageKey.BirthYear,
      country: OnboardingMessageKey.Country,
    });
  });

  it('clears the message for an answer as soon as it is changed', async () => {
    const { flow } = await setup();
    await flow.next();

    flow.update({ field: 'birthYear', value: '1990' });

    expect(flow.errors.value.birthYear).toBeUndefined();
    expect(flow.errors.value.needs).toBe(OnboardingMessageKey.Needs);
  });

  it('stops someone under 18 on this device, even without a country, and sends nothing', async () => {
    const sent: string[] = [];
    const { flow } = await setup({
      api: (base) => ({
        saveProfile: async (s) => (sent.push('save'), base.saveProfile(s)),
        checkInvite: async (c) => (sent.push('check'), base.checkInvite(c)),
      }),
    });
    set(flow, { field: 'birthYear', value: String(NOW - 10) });

    await flow.next();

    expect(flow.stop.value).toBe(ProfileRejection.UnderAge);
    expect(sent).toEqual([]);
  });

  it('stops an adult outside the EU/EEA once everything else is answered', async () => {
    const { flow } = await setup();
    answerAbout(flow, { country: 'US' });

    await flow.next();

    expect(flow.stop.value).toBe(ProfileRejection.OutsideEea);
    expect(flow.step.value).toBe(OnboardingStep.About);
  });

  it('lets the person change their answers after a stop', async () => {
    const { flow } = await setup();
    answerAbout(flow, { country: 'US' });
    await flow.next();

    flow.changeAnswers();
    flow.update({ field: 'country', value: 'GR' });
    await flow.next();

    expect(flow.stop.value).toBeUndefined();
    expect(flow.step.value).toBe(OnboardingStep.Sport);
  });
});

describe('useOnboarding: the screens', () => {
  it('goes through every screen, with progress, and saves at the end', async () => {
    const { flow, onExit } = await setup();

    answerAbout(flow);
    expect([flow.stepNumber.value, flow.stepCount.value]).toEqual([1, 7]);
    await flow.next();
    expect(flow.step.value).toBe(OnboardingStep.Sport);
    answerSport(flow);
    await flow.next();
    expect(flow.step.value).toBe(OnboardingStep.Play);
    answerPlay(flow);
    await flow.next();
    expect(flow.step.value).toBe(OnboardingStep.Goal);
    flow.update({ field: 'goal', value: Goal.Strength });
    await flow.next();
    expect(flow.step.value).toBe(OnboardingStep.Week);
    expect(onExit).not.toHaveBeenCalled();
    answerWeek(flow);
    await flow.next();
    expect(flow.step.value).toBe(OnboardingStep.Style);
    await flow.next();
    expect(flow.step.value).toBe(OnboardingStep.Avoid);
    expect(onExit).not.toHaveBeenCalled();
    await flow.next();

    expect(onExit).toHaveBeenCalledExactlyOnceWith(OnboardingExit.Finished);
  });

  describe('the exercises to skip', () => {
    const heldStore = memoryPendingPicks;

    it('is skippable: nothing picked holds nothing', async () => {
      const { store, held } = heldStore();
      const { flow, onExit } = await setup({ pendingPicks: store });
      await reachLastScreen(flow);

      await flow.next();

      expect(onExit).toHaveBeenCalledWith(OnboardingExit.Finished);
      expect(held()).toEqual([]);
    });

    it('holds what was picked for the consent screen and sends nothing to the server yet', async () => {
      const { store, held } = heldStore();
      const sent: unknown[] = [];
      const { flow, onExit } = await setup({
        pendingPicks: store,
        api: () => ({
          saveExerciseDislikes: async (list) => {
            sent.push(list);
            return list;
          },
        }),
      });
      await reachLastScreen(flow);
      flow.update({ field: 'avoidExerciseIds', value: ['fake-push-up'] });

      await flow.next();

      expect(held()).toEqual(['fake-push-up']);
      expect(sent).toEqual([]);
      expect(onExit).toHaveBeenCalledWith(OnboardingExit.Finished);
    });

    it('holds nothing for food only, which never sees the screen', async () => {
      const { store, held } = heldStore();
      const { flow } = await setup({ pendingPicks: store });
      await reachLastScreen(flow, Need.Food);
      flow.update({ field: 'avoidExerciseIds', value: ['fake-push-up'] });

      await flow.next();

      expect(held()).toEqual([]);
    });
  });

  describe('the training style', () => {
    /** Records the order of the two saves, delegating to the fake API. */
    const recording =
      (calls: string[], failStyle = false) =>
      (base: ApiClient): Partial<ApiClient> => ({
        saveProfile: async (submission) => {
          calls.push('profile');
          return base.saveProfile(submission);
        },
        saveTrainingStyle: async (choice) => {
          calls.push(`style:${choice.style}`);
          if (failStyle) throw new Error('no connection');
          return base.saveTrainingStyle(choice);
        },
      });

    it('is saved after the profile', async () => {
      const calls: string[] = [];
      const { flow, onExit, services } = await setup({ api: recording(calls) });
      await reachLastScreen(flow);
      flow.update({ field: 'trainingStyle', value: TrainingStyle.Hyrox });

      await flow.next();

      expect(calls).toEqual(['profile', `style:${TrainingStyle.Hyrox}`]);
      expect(await services.api.getTrainingStyle()).toEqual({ style: TrainingStyle.Hyrox });
      expect(onExit).toHaveBeenCalledWith(OnboardingExit.Finished);
    });

    it('is skippable: nothing picked saves no style', async () => {
      const calls: string[] = [];
      const { flow } = await setup({ api: recording(calls) });
      await reachLastScreen(flow);

      await flow.next();

      expect(calls).toEqual(['profile']);
    });

    it('is not saved for food only, which never sees the screen', async () => {
      const calls: string[] = [];
      const { flow } = await setup({ api: recording(calls) });
      await reachLastScreen(flow, Need.Food);
      flow.update({ field: 'trainingStyle', value: TrainingStyle.Hyrox });

      await flow.next();

      expect(calls).toEqual(['profile']);
    });

    it('does not hold anyone back when saving it fails: Settings can set it later', async () => {
      const calls: string[] = [];
      const { flow, onExit } = await setup({ api: recording(calls, true) });
      await reachLastScreen(flow);
      flow.update({ field: 'trainingStyle', value: TrainingStyle.Hyrox });

      await flow.next();

      expect(calls).toEqual(['profile', `style:${TrainingStyle.Hyrox}`]);
      expect(onExit).toHaveBeenCalledExactlyOnceWith(OnboardingExit.Finished);
    });
  });

  it('skips the training week and saves after the Goal for food only', async () => {
    const { flow, onExit } = await setup();

    await reachLastScreen(flow, Need.Food);

    expect(flow.step.value).toBe(OnboardingStep.Goal);
    expect(flow.stepCount.value).toBe(4);
    await flow.next();
    expect(onExit).toHaveBeenCalledWith(OnboardingExit.Finished);
  });

  it('holds each screen until its answers are valid', async () => {
    const { flow } = await setup();
    answerAbout(flow);
    await flow.next();

    await flow.next();
    expect(flow.step.value).toBe(OnboardingStep.Sport);
    expect(Object.keys(flow.errors.value)).toEqual(['sport']);

    set(flow, { field: 'sport', value: SportKind.Other });
    await flow.next();
    expect(flow.errors.value.otherSportName).toBe(OnboardingMessageKey.OtherSportName);

    set(flow, { field: 'otherSportName', value: 'Surf-ski' });
    await flow.next();
    expect(flow.step.value).toBe(OnboardingStep.Play);
    await flow.next();
    expect(Object.keys(flow.errors.value).sort()).toEqual(['playDays', 'playIntensity']);
  });

  it('asks for as many available days as Sessions per week', async () => {
    const { flow, onExit } = await setup();
    await reachLastScreen(flow, Need.Both, false);
    set(flow, { field: 'availableDays', value: [Weekday.Mon, Weekday.Wed] });

    await flow.next();

    expect(flow.errors.value.availableDays).toBe(OnboardingMessageKey.AvailableDays);
    expect(onExit).not.toHaveBeenCalled();

    set(flow, { field: 'sessionsPerWeek', value: 2 });
    expect(flow.errors.value.availableDays).toBeUndefined();
    await flow.next();
    expect(flow.step.value).toBe(OnboardingStep.Style);
    await flow.next();
    expect(flow.step.value).toBe(OnboardingStep.Avoid);
    await flow.next();
    expect(onExit).toHaveBeenCalledWith(OnboardingExit.Finished);
  });

  it('goes back a screen and keeps the answers', async () => {
    const { flow } = await setup();
    answerAbout(flow);
    await flow.next();

    flow.back();

    expect(flow.step.value).toBe(OnboardingStep.About);
    expect(flow.draft.value.birthYear).toBe('1990');
  });
});

describe('useOnboarding: saving', () => {
  it('goes back to the invite screen when the server turns the invite down', async () => {
    const { flow, onExit, services } = await setup();
    await reachLastScreen(flow);
    services.inviteStorage.save(FAKE_INVITE.usedCode);

    await flow.next();

    expect(onExit).toHaveBeenCalledExactlyOnceWith(OnboardingExit.InviteRejected);
  });

  it('shows the stop when the server applies the age rule after all', async () => {
    const { flow, onExit } = await setup({ signedIn: true });
    await reachLastScreen(flow);
    // A clock that disagrees with the server's: the device thinks the year is earlier.
    set(flow, { field: 'birthYear', value: String(new Date().getUTCFullYear() - 10) });

    await flow.next();

    expect(flow.stop.value).toBe(ProfileRejection.UnderAge);
    expect(flow.step.value).toBe(OnboardingStep.About);
    expect(onExit).not.toHaveBeenCalled();
  });

  it('sends the person back to the sport when they asked for too many sports', async () => {
    const { flow, onExit } = await setup({
      api: () => ({
        saveProfile: async () => ({
          status: SaveProfileStatus.Rejected,
          reason: ProfileRejection.TooManySportRequests,
        }),
      }),
    });
    await reachLastScreen(flow);

    await flow.next();

    expect(flow.step.value).toBe(OnboardingStep.Sport);
    expect(flow.errors.value).toEqual({
      otherSportName: OnboardingMessageKey.TooManySportRequests,
    });
    expect(flow.stop.value).toBeUndefined();
    expect(onExit).not.toHaveBeenCalled();
  });

  it('asks for another Goal when the server says body composition is unavailable', async () => {
    const { flow, onExit } = await setup({
      api: () => ({
        saveProfile: async () => ({
          status: SaveProfileStatus.Rejected,
          reason: ProfileRejection.GoalUnavailable,
        }),
      }),
    });
    await reachLastScreen(flow);

    await flow.next();

    expect(flow.step.value).toBe(OnboardingStep.Goal);
    expect(flow.errors.value).toEqual({ goal: OnboardingMessageKey.GoalUnavailable });
    expect(flow.stop.value).toBeUndefined();
    expect(onExit).not.toHaveBeenCalled();
  });

  it('explains being offline and lets the person try again', async () => {
    const { flow, onExit, services } = await setup();
    await reachLastScreen(flow);
    let online = false;
    // The device goes offline right before the last Continue.
    Object.assign(services.network, { isOnline: () => online });

    await flow.next();
    expect(flow.errorKey.value).toBe(OnboardingMessageKey.Offline);
    expect(flow.busy.value).toBe(false);
    expect(onExit).not.toHaveBeenCalled();

    online = true;
    await flow.next();
    expect(onExit).toHaveBeenCalledWith(OnboardingExit.Finished);
  });

  it('shows the generic message for a failure it does not know', async () => {
    const { flow } = await setup({
      api: () => ({
        saveProfile: async () => {
          throw new AppError(AppErrorCode.Unknown);
        },
      }),
    });
    await reachLastScreen(flow);

    await flow.next();

    expect(flow.errorKey.value).toBe(OnboardingMessageKey.Unknown);
  });

  it('sends a person whose session ended back to the start', async () => {
    const { flow, onExit, services } = await setup();
    await reachLastScreen(flow);
    await services.auth.signOut();

    await flow.next();

    expect(onExit).toHaveBeenCalledWith(OnboardingExit.SignedOut);
  });
});
