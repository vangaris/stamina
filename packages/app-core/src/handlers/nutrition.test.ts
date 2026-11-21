import {
  AnotherIdeaRejection,
  AnotherIdeaStatus,
  ApiError,
  NutritionStatus,
  SaveNutritionSetupRejection,
  SaveNutritionSetupStatus,
  type ApiClient,
  type LogMeal,
  type LogWater,
  type NutritionSetup,
  type NutritionState,
} from '@stamina/contracts';
import {
  Allergen,
  BodyDirection,
  Equipment,
  CookingEffort,
  DayType,
  EatingPattern,
  EnergySex,
  EverydayActivity,
  Goal,
  IdeaSource,
  MealLogStatus,
  MealSlot,
  Origin,
  ScreeningQuestion,
  TEMPLATES,
  WaterAmount,
  addDays,
  getTemplate,
  mealIdeas,
  templateAllergens,
  templateOrigins,
} from '@stamina/domain';
import { newId } from '@stamina/ids';
import { describe, expect, it } from 'vitest';
import { QUEUED_RESULT } from '../config.ts';
import { createAppSync } from '../create-app-sync.ts';
import { createServices } from '../create-services.ts';
import { ServicesMode } from '../enums/services-mode.ts';
import {
  AppErrorCode,
  anotherIdea,
  exportData,
  getEquipment,
  getNutrition,
  logMeal,
  logWater,
  saveEquipment,
  saveFoodDislikes,
  saveFoodLikes,
  saveNutritionSetup,
  signOut,
} from '../index.ts';
import { buildProfileAnswers } from '../testing/build-profile-answers.ts';
import { readyToTrain } from '../testing/ready-to-train.ts';

const today = () => new Date().toISOString().slice(0, 10);

const setupOf = (overrides: Partial<NutritionSetup> = {}): NutritionSetup => ({
  sex: EnergySex.Male,
  heightCm: 180,
  weightKg: 80,
  everydayActivity: EverydayActivity.OnFeet,
  eatingPattern: EatingPattern.Everything,
  allergens: [],
  dislikes: [],
  mealsPerDay: 3,
  cookingEffort: CookingEffort.Normal,
  bodyDirection: null,
  ...overrides,
});

const waterOf = (overrides: Partial<LogWater> = {}): LogWater => ({
  id: newId(),
  ml: WaterAmount.Small,
  date: today(),
  ...overrides,
});

const mealOf = (overrides: Partial<LogMeal> = {}): LogMeal => ({
  id: newId(),
  date: today(),
  slotIndex: 0,
  status: MealLogStatus.Ate,
  ...overrides,
});

/** A person who plays no fixed days (so every day is a rest day), with a switch for the network and a sync runner. */
async function setup(
  answers = buildProfileAnswers({ playVaries: true, playDays: [] }),
  yes: ScreeningQuestion[] = [],
  wrapApi?: (api: ApiClient) => ApiClient,
) {
  const network = { online: true };
  const base = createServices({ mode: ServicesMode.Test });
  const ready = await readyToTrain(answers, yes, {
    api: wrapApi ? wrapApi(base.api) : base.api,
    auth: base.auth,
    network: { isOnline: () => network.online },
  });
  const sync = createAppSync({ services: ready.services, stores: ready.stores });
  return { ...ready, network, sync, server: base.api };
}

/** The water of the day Meals shows, failing when Meals is not ready. */
async function waterOn(read: () => Promise<NutritionState>) {
  const state = await read();
  if (state.status !== NutritionStatus.Ready) throw new Error(`nutrition is ${state.status}`);
  return state.water;
}

describe('Meals through the mediator', () => {
  describe('Unlock Meals', () => {
    it('is locked until the setup is saved, then ready for today with the saved basis weight', async () => {
      const { mediator } = await setup();
      expect(await mediator.send(getNutrition(today()))).toEqual({
        status: NutritionStatus.Locked,
      });

      const saved = await mediator.send(saveNutritionSetup(setupOf()));

      expect(saved).toMatchObject({ status: SaveNutritionSetupStatus.Saved });
      const state = await mediator.send(getNutrition(today()));
      expect(state).toMatchObject({
        status: NutritionStatus.Ready,
        date: today(),
        setup: { weightKg: 80 },
        targets: { dayType: DayType.Rest, drinksMl: 2000 },
        water: { ml: 0, targetMl: 2000 },
      });
      expect(state.status === NutritionStatus.Ready && state.meals).toHaveLength(3);
    });

    it('refuses an invalid setup before anything is sent, online or off', async () => {
      const { mediator, network, server } = await setup();

      for (const online of [true, false]) {
        network.online = online;
        for (const bad of [
          setupOf({ heightCm: 100 }),
          setupOf({ weightKg: 10 }),
          setupOf({ mealsPerDay: 2 }),
        ]) {
          await expect(mediator.send(saveNutritionSetup(bad))).rejects.toMatchObject({
            code: AppErrorCode.ValidationFailed,
          });
        }
      }

      expect((await server.getNutrition(today())).status).toBe(NutritionStatus.Locked);
    });

    it('rejects Offline and keeps nothing while offline', async () => {
      const { mediator, network, server } = await setup();
      network.online = false;

      await expect(mediator.send(saveNutritionSetup(setupOf()))).rejects.toMatchObject({
        code: AppErrorCode.Offline,
      });

      expect((await server.getNutrition(today())).status).toBe(NutritionStatus.Locked);
    });

    it('answers a body direction without a body-composition Goal as Rejected, a result and not an error', async () => {
      const { mediator } = await setup();

      const result = await mediator.send(
        saveNutritionSetup(setupOf({ bodyDirection: BodyDirection.LoseFat })),
      );

      expect(result).toEqual({
        status: SaveNutritionSetupStatus.Rejected,
        reason: SaveNutritionSetupRejection.BodyDirectionNotAllowed,
      });
      expect((await mediator.send(getNutrition(today()))).status).toBe(NutritionStatus.Locked);
    });

    it('takes a body direction for a body-composition Goal and applies it', async () => {
      const { mediator } = await setup(
        buildProfileAnswers({ goal: Goal.BodyComposition, playVaries: true, playDays: [] }),
      );

      await mediator.send(saveNutritionSetup(setupOf({ bodyDirection: BodyDirection.LoseFat })));

      expect(await mediator.send(getNutrition(today()))).toMatchObject({
        setup: { bodyDirection: BodyDirection.LoseFat },
        targets: { deficitKcal: -400 },
      });
    });

    it('is off for a person whose Screening turned Nutrition off: no targets, no setup', async () => {
      const { mediator } = await setup(undefined, [ScreeningQuestion.EatingDisorder]);

      expect(await mediator.send(getNutrition(today()))).toEqual({ status: NutritionStatus.Off });
      expect(await mediator.send(saveNutritionSetup(setupOf()))).toEqual({
        status: SaveNutritionSetupStatus.Rejected,
        reason: SaveNutritionSetupRejection.NutritionOff,
      });
    });
  });

  describe('foods I avoid', () => {
    it('replaces the dislikes of a saved setup and shows them in Meals', async () => {
      const { mediator } = await setup();
      await mediator.send(saveNutritionSetup(setupOf({ dislikes: ['olives'] })));

      const saved = await mediator.send(saveFoodDislikes({ dislikes: ['okra', 'anchovies'] }));

      expect(saved).toEqual({ dislikes: ['okra', 'anchovies'] });
      const state = await mediator.send(getNutrition(today()));
      expect(state.status === NutritionStatus.Ready && state.setup.dislikes).toEqual([
        'okra',
        'anchovies',
      ]);
    });

    it('is refused before the setup, with a list over the limit, and while offline', async () => {
      const { mediator, network } = await setup();
      await expect(mediator.send(saveFoodDislikes({ dislikes: ['okra'] }))).rejects.toBeDefined();

      await mediator.send(saveNutritionSetup(setupOf()));
      await expect(
        mediator.send(
          saveFoodDislikes({ dislikes: Array.from({ length: 11 }, (_, i) => `food ${i}`) }),
        ),
      ).rejects.toMatchObject({ code: AppErrorCode.ValidationFailed });
      network.online = false;
      await expect(mediator.send(saveFoodDislikes({ dislikes: ['okra'] }))).rejects.toMatchObject({
        code: AppErrorCode.Offline,
      });
    });
  });

  describe('logging water', () => {
    it('writes the log locally, sends it, and counts it once in the day', async () => {
      const { mediator, services, server } = await setup();
      await mediator.send(saveNutritionSetup(setupOf()));
      const first = waterOf({ ml: WaterAmount.Small });

      const result = await mediator.send(logWater(first));
      await mediator.send(logWater(waterOf({ ml: WaterAmount.Large })));

      expect(result).toEqual({ id: first.id, date: today(), ml: WaterAmount.Small });
      expect(await services.waterLog.list()).toEqual([]);
      expect(await services.offlineQueue.pending()).toEqual([]);
      expect(await waterOn(() => mediator.send(getNutrition(today())))).toEqual({
        ml: 750,
        targetMl: 2000,
      });
      expect(await waterOn(() => server.getNutrition(today()))).toMatchObject({ ml: 750 });
    });

    it('takes only 250 or 500 ml, refusing anything else before it is written or queued', async () => {
      const { mediator, services, network } = await setup();
      await mediator.send(saveNutritionSetup(setupOf()));

      for (const online of [true, false]) {
        network.online = online;
        for (const ml of [0, 100, 300, 1000]) {
          await expect(
            mediator.send(logWater({ ...waterOf(), ml: ml as WaterAmount })),
          ).rejects.toMatchObject({ code: AppErrorCode.ValidationFailed });
        }
      }

      expect(await services.waterLog.list()).toEqual([]);
      expect(await services.offlineQueue.pending()).toEqual([]);
    });

    it('is refused with a 422 while Nutrition is off, and leaves nothing on the device or in the queue', async () => {
      const { mediator, services } = await setup(undefined, [ScreeningQuestion.EatingDisorder]);

      await expect(mediator.send(logWater(waterOf()))).rejects.toBeDefined();

      expect(await services.waterLog.list()).toEqual([]);
      expect(await services.offlineQueue.pending()).toEqual([]);
    });

    describe('offline', () => {
      it('queues the log, keeps it on the device and counts it in the day’s water', async () => {
        const { mediator, network, services } = await setup();
        await mediator.send(saveNutritionSetup(setupOf()));
        await mediator.send(getNutrition(today()));
        network.online = false;
        const water = waterOf({ ml: WaterAmount.Large });

        expect(await mediator.send(logWater(water))).toBe(QUEUED_RESULT);

        expect((await services.waterLog.list()).map((row) => row.water.id)).toEqual([water.id]);
        expect(await services.offlineQueue.pending()).toHaveLength(1);
        expect(await waterOn(() => mediator.send(getNutrition(today())))).toMatchObject({
          ml: 500,
        });
        await mediator.send(logWater(waterOf({ ml: WaterAmount.Small })));
        expect(await waterOn(() => mediator.send(getNutrition(today())))).toMatchObject({
          ml: 750,
        });
      });

      it('replays on reconnect once, and the day does not count it twice', async () => {
        const { mediator, network, services, sync, server } = await setup();
        await mediator.send(saveNutritionSetup(setupOf()));
        await mediator.send(getNutrition(today()));
        network.online = false;
        await mediator.send(logWater(waterOf({ ml: WaterAmount.Large })));
        network.online = true;

        expect(await sync()).toEqual({ replayed: 1, remaining: 0 });
        expect(await sync()).toEqual({ replayed: 0, remaining: 0 });

        expect(await waterOn(() => server.getNutrition(today()))).toMatchObject({ ml: 500 });
        expect(await services.waterLog.list()).toEqual([]);
        expect(await waterOn(() => mediator.send(getNutrition(today())))).toMatchObject({
          ml: 500,
        });
      });

      it('rejects Offline for a day never fetched, and for any other day than the one kept', async () => {
        const { mediator, network } = await setup();
        await mediator.send(saveNutritionSetup(setupOf()));
        network.online = false;

        await expect(mediator.send(getNutrition(today()))).rejects.toMatchObject({
          code: AppErrorCode.Offline,
        });

        network.online = true;
        await mediator.send(getNutrition(today()));
        network.online = false;
        await expect(mediator.send(getNutrition(addDays(today(), -1)))).rejects.toMatchObject({
          code: AppErrorCode.Offline,
        });
        expect((await mediator.send(getNutrition(today()))).status).toBe(NutritionStatus.Ready);
      });

      it('queues the log when the send cannot reach the server, and a sync delivers it once', async () => {
        let calls = 0;
        const { mediator, services, sync, server } = await setup(undefined, [], (api) => ({
          ...api,
          logWater: async (water) => {
            calls += 1;
            if (calls === 1) throw new TypeError('Failed to fetch');
            return api.logWater(water);
          },
        }));
        await mediator.send(saveNutritionSetup(setupOf()));

        expect(await mediator.send(logWater(waterOf()))).toBe(QUEUED_RESULT);
        expect(await services.offlineQueue.pending()).toHaveLength(1);
        expect(await sync()).toEqual({ replayed: 1, remaining: 0 });

        expect(await waterOn(() => server.getNutrition(today()))).toMatchObject({ ml: 250 });
        expect(await services.waterLog.list()).toEqual([]);
      });

      it('does not count a log twice when the server saved it but the answer was lost', async () => {
        let calls = 0;
        const { mediator, services, sync, server } = await setup(undefined, [], (api) => ({
          ...api,
          logWater: async (water) => {
            calls += 1;
            const stored = await api.logWater(water);
            if (calls === 1) throw new TypeError('Failed to fetch');
            return stored;
          },
        }));
        await mediator.send(saveNutritionSetup(setupOf()));

        expect(await mediator.send(logWater(waterOf()))).toBe(QUEUED_RESULT);
        await sync();

        expect(await waterOn(() => server.getNutrition(today()))).toMatchObject({ ml: 250 });
        expect(await waterOn(() => mediator.send(getNutrition(today())))).toMatchObject({
          ml: 250,
        });
        expect(await services.waterLog.list()).toEqual([]);
      });
    });

    describe('a permanent client error', () => {
      it.each([400, 404, 409, 422])(
        'on an online send (%i) takes the log off the device and queues nothing',
        async (status) => {
          const { mediator, services } = await setup(undefined, [], (api) => ({
            ...api,
            logWater: async () => {
              throw new ApiError(status);
            },
          }));

          await expect(mediator.send(logWater(waterOf()))).rejects.toBeDefined();

          expect(await services.waterLog.list()).toEqual([]);
          expect(await services.offlineQueue.pending()).toEqual([]);
        },
      );

      it('on a replay drops the queued log and its local row', async () => {
        const { mediator, network, services, sync } = await setup(undefined, [], (api) => ({
          ...api,
          logWater: async () => {
            throw new ApiError(400);
          },
        }));
        network.online = false;
        await mediator.send(logWater(waterOf()));
        network.online = true;

        expect(await sync()).toEqual({ replayed: 1, remaining: 0 });

        expect(await services.waterLog.list()).toEqual([]);
        expect(await services.offlineQueue.pending()).toEqual([]);
      });
    });
  });

  describe('meal ideas', () => {
    const readyOn = async (read: () => Promise<NutritionState>) => {
      const state = await read();
      if (state.status !== NutritionStatus.Ready) throw new Error(`nutrition is ${state.status}`);
      return state;
    };

    it('gives every slot an idea the rules built from the setup, and no status yet', async () => {
      const { mediator } = await setup();
      const person = setupOf({
        eatingPattern: EatingPattern.Vegan,
        allergens: [Allergen.TreeNuts],
        dislikes: ['okra'],
        mealsPerDay: 5,
      });
      await mediator.send(saveNutritionSetup(person));

      const state = await readyOn(() => mediator.send(getNutrition(today())));

      expect(state.meals).toHaveLength(5);
      expect(state.meals.map(({ idea }) => idea).length).toBe(5);
      expect(state.meals.map(({ status }) => status)).toEqual([null, null, null, null, null]);
      expect(state.meals.map(({ idea }) => idea)).toEqual(
        mealIdeas({
          date: today(),
          pattern: person.eatingPattern,
          allergens: person.allergens,
          dislikes: person.dislikes,
          effort: person.cookingEffort,
          mealsPerDay: person.mealsPerDay,
          targets: state.targets,
        }),
      );
      for (const { idea, slot } of state.meals) {
        const template = getTemplate(idea!.templateId!)!;
        expect(template.slot).toBe(slot);
        expect(templateAllergens(template)).not.toContain(Allergen.TreeNuts);
        expect(templateOrigins(template).every((origin) => origin === Origin.Plant)).toBe(true);
      }
    });

    it('keeps the ideas of the day last fetched when there is no signal', async () => {
      const { mediator, network } = await setup();
      await mediator.send(saveNutritionSetup(setupOf()));
      const online = await readyOn(() => mediator.send(getNutrition(today())));
      network.online = false;

      const offline = await readyOn(() => mediator.send(getNutrition(today())));

      expect(offline.meals).toEqual(online.meals);
      expect(offline.meals.every(({ idea }) => idea !== null)).toBe(true);
    });
  });

  describe('another idea', () => {
    it('serves the next template for the slot and shows it when the day is read again', async () => {
      const { mediator } = await setup();
      await mediator.send(saveNutritionSetup(setupOf()));
      const before = await mediator.send(getNutrition(today()));
      if (before.status !== NutritionStatus.Ready) throw new Error('not ready');
      const shown = before.meals[0]!.idea!;

      const result = await mediator.send(anotherIdea({ slotIndex: 0 }));

      if (result.status !== AnotherIdeaStatus.Ok) throw new Error('rejected');
      expect(result.meal.idea).toMatchObject({ source: IdeaSource.Template, title: null });
      expect(result.meal.idea!.templateId).not.toBe(shown.templateId);
      const after = await mediator.send(getNutrition(today()));
      expect(after.status === NutritionStatus.Ready && after.meals[0]!.idea).toEqual(
        result.meal.idea,
      );
    });

    it('walks through different dishes before showing one again, and never the dish another slot shows', async () => {
      const { mediator } = await setup();
      await mediator.send(saveNutritionSetup(setupOf({ mealsPerDay: 5 })));
      const before = await mediator.send(getNutrition(today()));
      if (before.status !== NutritionStatus.Ready) throw new Error('not ready');
      const snacks = before.meals.flatMap(({ slot }, index) =>
        slot === MealSlot.Snack ? [index] : [],
      );
      const [first, second] = snacks as [number, number];
      const seen = [before.meals[first]!.idea!.templateId!];

      for (let tap = 0; tap < 3; tap += 1) {
        const result = await mediator.send(anotherIdea({ slotIndex: first }));
        if (result.status !== AnotherIdeaStatus.Ok) throw new Error('rejected');
        seen.push(result.meal.idea!.templateId!);
      }

      expect(new Set(seen).size).toBe(seen.length);
      const after = await mediator.send(getNutrition(today()));
      if (after.status !== NutritionStatus.Ready) throw new Error('not ready');
      expect(after.meals[second]!.idea!.templateId).toBe(before.meals[second]!.idea!.templateId);
      expect(seen.slice(1)).not.toContain(before.meals[second]!.idea!.templateId);
    });

    it('rejects Offline: another idea is never queued', async () => {
      const { mediator, network } = await setup();
      await mediator.send(saveNutritionSetup(setupOf()));
      network.online = false;

      await expect(mediator.send(anotherIdea({ slotIndex: 0 }))).rejects.toMatchObject({
        code: AppErrorCode.Offline,
      });
    });

    it('refuses a slot outside 0 to 4 before anything is sent', async () => {
      const { mediator } = await setup();
      await mediator.send(saveNutritionSetup(setupOf()));

      await expect(mediator.send(anotherIdea({ slotIndex: 5 }))).rejects.toBeDefined();
    });

    it('answers Locked before the setup is saved and NutritionOff while Nutrition is off, as results', async () => {
      const locked = await setup();
      expect(await locked.mediator.send(anotherIdea({ slotIndex: 0 }))).toEqual({
        status: AnotherIdeaStatus.Rejected,
        reason: AnotherIdeaRejection.Locked,
      });

      const off = await setup(undefined, [ScreeningQuestion.EatingDisorder]);
      expect(await off.mediator.send(anotherIdea({ slotIndex: 0 }))).toEqual({
        status: AnotherIdeaStatus.Rejected,
        reason: AnotherIdeaRejection.NutritionOff,
      });
    });

    it('answers SlotLogged for a slot with a meal logged, and keeps the dish it showed', async () => {
      const { mediator } = await setup();
      await mediator.send(saveNutritionSetup(setupOf()));
      await mediator.send(logMeal(mealOf({ slotIndex: 1, status: MealLogStatus.Ate })));
      const before = await mediator.send(getNutrition(today()));
      if (before.status !== NutritionStatus.Ready) throw new Error('not ready');

      expect(await mediator.send(anotherIdea({ slotIndex: 1 }))).toEqual({
        status: AnotherIdeaStatus.Rejected,
        reason: AnotherIdeaRejection.SlotLogged,
      });

      const after = await mediator.send(getNutrition(today()));
      expect(after.status === NutritionStatus.Ready && after.meals[1]!.idea).toEqual(
        before.meals[1]!.idea,
      );
    });
  });

  describe('logging meals', () => {
    const statusesOn = async (read: () => Promise<NutritionState>) => {
      const state = await read();
      if (state.status !== NutritionStatus.Ready) throw new Error(`nutrition is ${state.status}`);
      return state.meals.map(({ status }) => status);
    };

    it('writes the log locally, sends it, and shows the status on its slot, once', async () => {
      const { mediator, services, server } = await setup();
      await mediator.send(saveNutritionSetup(setupOf()));
      const first = mealOf({ slotIndex: 1, status: MealLogStatus.Other });

      const result = await mediator.send(logMeal(first));

      expect(result).toEqual({
        id: first.id,
        date: today(),
        slotIndex: 1,
        status: MealLogStatus.Other,
      });
      expect(await services.mealLogs.list()).toEqual([]);
      expect(await services.offlineQueue.pending()).toEqual([]);
      expect(await statusesOn(() => mediator.send(getNutrition(today())))).toEqual([
        null,
        MealLogStatus.Other,
        null,
      ]);
      expect(await statusesOn(() => server.getNutrition(today()))).toEqual([
        null,
        MealLogStatus.Other,
        null,
      ]);
    });

    it('lets the latest tap on a slot win', async () => {
      const { mediator } = await setup();
      await mediator.send(saveNutritionSetup(setupOf()));

      await mediator.send(logMeal(mealOf({ status: MealLogStatus.Ate })));
      await mediator.send(logMeal(mealOf({ status: MealLogStatus.Skipped })));

      expect(await statusesOn(() => mediator.send(getNutrition(today())))).toEqual([
        MealLogStatus.Skipped,
        null,
        null,
      ]);
    });

    it('sends the template the person saw with the tap', async () => {
      const sent: unknown[] = [];
      const { mediator } = await setup(undefined, [], (api) => ({
        ...api,
        logMeal: async (meal) => {
          sent.push(meal);
          return api.logMeal(meal);
        },
      }));
      await mediator.send(saveNutritionSetup(setupOf()));
      const meal = mealOf({ templateId: TEMPLATES[0]!.id });

      await mediator.send(logMeal(meal));

      expect(sent).toEqual([meal]);
    });

    it('takes only a slot of 0 to 4 and a known status, refusing the rest before it is written or queued', async () => {
      const { mediator, services, network } = await setup();
      await mediator.send(saveNutritionSetup(setupOf()));
      const bad = [
        { ...mealOf(), slotIndex: -1 },
        { ...mealOf(), slotIndex: 5 },
        { ...mealOf(), slotIndex: 1.5 },
        { ...mealOf(), status: 'eaten' as MealLogStatus },
        { ...mealOf(), templateId: '' },
        { ...mealOf(), id: 'not-a-uuid' },
      ];

      for (const online of [true, false]) {
        network.online = online;
        for (const meal of bad) {
          await expect(mediator.send(logMeal(meal))).rejects.toMatchObject({
            code: AppErrorCode.ValidationFailed,
          });
        }
      }

      expect(await services.mealLogs.list()).toEqual([]);
      expect(await services.offlineQueue.pending()).toEqual([]);
    });

    it('is refused with a 422 while Nutrition is off, and leaves nothing on the device or in the queue', async () => {
      const { mediator, services } = await setup(undefined, [ScreeningQuestion.EatingDisorder]);

      await expect(mediator.send(logMeal(mealOf()))).rejects.toBeDefined();

      expect(await services.mealLogs.list()).toEqual([]);
      expect(await services.offlineQueue.pending()).toEqual([]);
    });

    describe('offline', () => {
      it('queues the log, keeps it on the device and shows its status on the slot', async () => {
        const { mediator, network, services } = await setup();
        await mediator.send(saveNutritionSetup(setupOf()));
        await mediator.send(getNutrition(today()));
        network.online = false;
        const meal = mealOf({ slotIndex: 2, status: MealLogStatus.Ate });

        expect(await mediator.send(logMeal(meal))).toBe(QUEUED_RESULT);

        expect((await services.mealLogs.list()).map((row) => row.meal.id)).toEqual([meal.id]);
        expect(await services.offlineQueue.pending()).toHaveLength(1);
        expect(await statusesOn(() => mediator.send(getNutrition(today())))).toEqual([
          null,
          null,
          MealLogStatus.Ate,
        ]);
      });

      it('shows a slot changed offline as the new status, over what the server had', async () => {
        const { mediator, network } = await setup();
        await mediator.send(saveNutritionSetup(setupOf()));
        await mediator.send(logMeal(mealOf({ status: MealLogStatus.Ate })));
        await mediator.send(getNutrition(today()));
        network.online = false;

        await mediator.send(logMeal(mealOf({ status: MealLogStatus.Skipped })));

        expect(await statusesOn(() => mediator.send(getNutrition(today())))).toEqual([
          MealLogStatus.Skipped,
          null,
          null,
        ]);
      });

      it('replays on reconnect once, and the slot keeps the status the person left it with', async () => {
        const { mediator, network, services, sync, server } = await setup();
        await mediator.send(saveNutritionSetup(setupOf()));
        await mediator.send(getNutrition(today()));
        network.online = false;
        await mediator.send(logMeal(mealOf({ status: MealLogStatus.Ate })));
        await mediator.send(logMeal(mealOf({ status: MealLogStatus.Other })));
        network.online = true;

        expect(await sync()).toEqual({ replayed: 2, remaining: 0 });
        expect(await sync()).toEqual({ replayed: 0, remaining: 0 });

        expect(await statusesOn(() => server.getNutrition(today()))).toEqual([
          MealLogStatus.Other,
          null,
          null,
        ]);
        expect(await services.mealLogs.list()).toEqual([]);
        expect(await statusesOn(() => mediator.send(getNutrition(today())))).toEqual([
          MealLogStatus.Other,
          null,
          null,
        ]);
      });

      it('queues the log when the send cannot reach the server, and a sync delivers it once', async () => {
        let calls = 0;
        const { mediator, services, sync, server } = await setup(undefined, [], (api) => ({
          ...api,
          logMeal: async (meal) => {
            calls += 1;
            if (calls === 1) throw new TypeError('Failed to fetch');
            return api.logMeal(meal);
          },
        }));
        await mediator.send(saveNutritionSetup(setupOf()));

        expect(await mediator.send(logMeal(mealOf()))).toBe(QUEUED_RESULT);
        expect(await services.offlineQueue.pending()).toHaveLength(1);
        expect(await sync()).toEqual({ replayed: 1, remaining: 0 });

        expect(await statusesOn(() => server.getNutrition(today()))).toEqual([
          MealLogStatus.Ate,
          null,
          null,
        ]);
        expect(await services.mealLogs.list()).toEqual([]);
      });

      it('stores a log once when the server saved it but the answer was lost', async () => {
        let calls = 0;
        const { mediator, services, sync, server } = await setup(undefined, [], (api) => ({
          ...api,
          logMeal: async (meal) => {
            calls += 1;
            const stored = await api.logMeal(meal);
            if (calls === 1) throw new TypeError('Failed to fetch');
            return stored;
          },
        }));
        await mediator.send(saveNutritionSetup(setupOf()));
        await mediator.send(logMeal(mealOf({ status: MealLogStatus.Ate })));
        await sync();

        expect(await statusesOn(() => server.getNutrition(today()))).toEqual([
          MealLogStatus.Ate,
          null,
          null,
        ]);
        expect(await statusesOn(() => mediator.send(getNutrition(today())))).toEqual([
          MealLogStatus.Ate,
          null,
          null,
        ]);
        expect(await services.mealLogs.list()).toEqual([]);
      });
    });

    describe('a permanent client error', () => {
      it.each([400, 404, 409, 422])(
        'on an online send (%i) takes the log off the device and queues nothing',
        async (status) => {
          const { mediator, services } = await setup(undefined, [], (api) => ({
            ...api,
            logMeal: async () => {
              throw new ApiError(status);
            },
          }));

          await expect(mediator.send(logMeal(mealOf()))).rejects.toBeDefined();

          expect(await services.mealLogs.list()).toEqual([]);
          expect(await services.offlineQueue.pending()).toEqual([]);
        },
      );

      it('on a replay drops the queued log and its local row', async () => {
        const { mediator, network, services, sync } = await setup(undefined, [], (api) => ({
          ...api,
          logMeal: async () => {
            throw new ApiError(400);
          },
        }));
        network.online = false;
        await mediator.send(logMeal(mealOf()));
        network.online = true;

        expect(await sync()).toEqual({ replayed: 1, remaining: 0 });

        expect(await services.mealLogs.list()).toEqual([]);
        expect(await services.offlineQueue.pending()).toEqual([]);
      });
    });
  });

  describe('on this device', () => {
    it('is wiped with the rest of the local data: logs and the cached day', async () => {
      const { mediator, network, services } = await setup();
      await mediator.send(saveNutritionSetup(setupOf()));
      await mediator.send(getNutrition(today()));
      network.online = false;
      await mediator.send(logWater(waterOf()));
      await mediator.send(logMeal(mealOf()));

      await services.localData.clear();

      expect(await services.waterLog.list()).toEqual([]);
      expect(await services.mealLogs.list()).toEqual([]);
      expect(await services.planCache.readNutrition(today())).toBeUndefined();
    });

    it('sends unsynced water and meal logs before signing out, then leaves nothing on the device', async () => {
      const delivered: string[] = [];
      const deliveredMeals: string[] = [];
      const { mediator, network, services } = await setup(undefined, [], (api) => ({
        ...api,
        logWater: async (water) => {
          delivered.push(water.id);
          return api.logWater(water);
        },
        logMeal: async (meal) => {
          deliveredMeals.push(meal.id);
          return api.logMeal(meal);
        },
      }));
      await mediator.send(saveNutritionSetup(setupOf()));
      network.online = false;
      const water = waterOf({ ml: WaterAmount.Large });
      await mediator.send(logWater(water));
      await mediator.send(logMeal(mealOf()));
      network.online = true;

      await mediator.send(signOut());

      expect(delivered).toEqual([water.id]);
      expect(deliveredMeals).toHaveLength(1);
      expect(await services.waterLog.list()).toEqual([]);
      expect(await services.mealLogs.list()).toEqual([]);
      expect(await services.offlineQueue.pending()).toEqual([]);
    });
  });
});

describe('Foods I like and My equipment through the mediator', () => {
  it('saves the liked foods after the setup and shows them in the setup', async () => {
    const { mediator } = await setup();
    await mediator.send(saveNutritionSetup(setupOf()));

    expect(await mediator.send(saveFoodLikes({ likes: ['salmon', 'oats'] }))).toEqual({
      likes: ['salmon', 'oats'],
    });
    const nutrition = await mediator.send(getNutrition(today()));
    expect(nutrition.status === NutritionStatus.Ready && nutrition.setup.likes).toEqual([
      'salmon',
      'oats',
    ]);
  });

  it('keeps the equipment as a whole sorted list, empty for "not said", and online only', async () => {
    const { mediator, network } = await setup();
    expect(await mediator.send(getEquipment())).toEqual({ equipment: [] });

    expect(
      await mediator.send(saveEquipment({ equipment: [Equipment.Dumbbell, Equipment.Barbell] })),
    ).toEqual({ equipment: [Equipment.Barbell, Equipment.Dumbbell] });
    expect((await mediator.send(exportData())).equipment).toEqual([
      Equipment.Barbell,
      Equipment.Dumbbell,
    ]);
    await expect(
      mediator.send(saveEquipment({ equipment: [Equipment.Box, Equipment.Box] })),
    ).rejects.toMatchObject({ code: AppErrorCode.ValidationFailed });
    network.online = false;
    await expect(mediator.send(getEquipment())).rejects.toMatchObject({
      code: AppErrorCode.Offline,
    });
  });
});
