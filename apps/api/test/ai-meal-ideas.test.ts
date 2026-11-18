import {
  AnotherIdeaRejection,
  AnotherIdeaStatus,
  ApiPath,
  HttpMethod,
  NutritionIdeas,
  NutritionStatus,
  nutritionStateSchema,
  userExportSchema,
  type NutritionMeal,
} from '@stamina/contracts';
import {
  Allergen,
  CookingEffort,
  DayType,
  EatingPattern,
  IdeaSource,
  INGREDIENTS,
  MealLogStatus,
  MealSlot,
  Origin,
  ScreeningQuestion,
  allowedIngredients,
  getIngredient,
  getTemplate,
  mealSlots,
} from '@stamina/domain';
import { Locale } from '@stamina/i18n';
import { eq, sql } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import {
  AiCallFailure,
  AiPurpose,
  LlmOutcome,
  unavailableAiProvider,
  type AiRequest,
} from '../src/ai/index.ts';
import { pseudonymizeUser } from '../src/ai/pseudonymize-user.ts';
import { llmCall, mealIdeaDay } from '../src/db/schema.ts';
import { withUser } from '../src/db/with-user.ts';
import { EXERCISE_DATA_DIR } from '../src/exercises/node.ts';
import {
  AnotherIdeaProblem,
  MEAL_IDEAS_ANOTHER_PER_DAY,
  MEAL_IDEAS_CLAIM_TTL_MS,
  MEAL_IDEAS_PROMPT_VERSION,
} from '../src/meals/index.ts';
import { activityOf, postActivity } from './support/activity-fixtures.ts';
import { FAKE_AI_MODEL } from './support/fake-ai.ts';
import {
  mealAvoidingShown,
  promptDataOf,
  validAnswer,
  validMeal,
  type AnswerMeal,
} from './support/meal-answers.ts';
import {
  foodUser,
  getReady,
  mealLogOf,
  postAnotherIdea,
  postMealLog,
  putSetup,
  setupOf,
} from './support/nutrition-fixtures.ts';
import { programUser } from './support/program-fixtures.ts';
import { queryRows } from './support/query-rows.ts';
import {
  PG_INSUFFICIENT_PRIVILEGE,
  type FixtureUser,
  type TestApi,
} from './support/safety-fixtures.ts';
import { createScratchDatabase, type ScratchDatabase } from './support/scratch-database.ts';
import { startTestApi, type TestApiOptions } from './support/test-api.ts';
import { TEST_ENCRYPTION_KEY } from './support/test-encryption-key.ts';

/** The server's clock; `DATE` is a Sunday with no training planned, so its day type is Rest. */
const NOW = new Date('2026-11-30T12:00:00.000Z');
const DATE = '2026-11-29';

type Responder = (request: AiRequest<unknown>) => unknown;

const isAi = ({ idea }: NutritionMeal) => idea?.source === IdeaSource.Ai;
const isTemplate = ({ idea }: NutritionMeal) => idea?.source === IdeaSource.Template;

describe('AI meal ideas', () => {
  let api: TestApi;
  /** The same database with the unavailable provider of Phase A: what ticket 17 served. */
  let phaseA: TestApi;
  let scratch: ScratchDatabase;
  const cleanups: (() => Promise<void>)[] = [];

  beforeAll(async () => {
    scratch = await createScratchDatabase(EXERCISE_DATA_DIR);
    api = await startTestApi({ databaseUrl: scratch.url, now: () => NOW });
    phaseA = await startTestApi({
      databaseUrl: scratch.url,
      now: () => NOW,
      aiProvider: unavailableAiProvider,
    });
  });
  afterAll(async () => {
    for (const cleanup of cleanups) await cleanup();
    await phaseA.close();
    await api.close();
    await scratch.drop();
  });

  /** An API of its own on its own database, so earlier calls and spend do not count. */
  const ownApi = async (options: TestApiOptions) => {
    const database = await createScratchDatabase(EXERCISE_DATA_DIR);
    const own = await startTestApi({ databaseUrl: database.url, now: () => NOW, ...options });
    cleanups.push(async () => {
      await own.close();
      await database.drop();
    });
    return own;
  };

  /** Runs `run` with the fake model answering by `answer`, and returns the prompts it was sent. */
  const withModel = async <T>(on: TestApi, answer: Responder, run: () => Promise<T>) => {
    on.ai.respondWith(answer);
    const before = on.ai.calls.length;
    try {
      const value = await run();
      return { value, requests: on.ai.calls.slice(before) };
    } finally {
      on.ai.respondWith(undefined);
    }
  };
  const meals = async (user: FixtureUser, date = DATE) => (await getReady(user, date)).meals;
  const callsOf = async (on: TestApi, user: FixtureUser) =>
    on.db
      .select()
      .from(llmCall)
      .where(eq(llmCall.userPseudonym, await pseudonymizeUser(TEST_ENCRYPTION_KEY, user.userId)))
      .orderBy(llmCall.at);
  const rowOf = async (on: TestApi, user: FixtureUser, date = DATE) =>
    (
      await on.db
        .select()
        .from(mealIdeaDay)
        .where(eq(mealIdeaDay.userId, user.userId))
        .orderBy(mealIdeaDay.date)
    ).find((row) => row.date === date);
  /** What Phase A serves the person: the rules' templates, with no model involved. */
  const templatesOf = async (user: FixtureUser, date = DATE): Promise<NutritionMeal[]> => {
    const response = await fetch(`${phaseA.baseUrl}${ApiPath.Nutrition}?date=${date}`, {
      headers: { authorization: `Bearer ${await phaseA.signToken(user.userId)}` },
    });
    const state = nutritionStateSchema.parse(await response.json());
    if (state.status !== NutritionStatus.Ready) throw new Error('not ready');
    return state.meals;
  };
  const good: Responder = (request) => validAnswer(request);
  /** A valid answer whose titles differ from call to call, so a regenerated slot is recognisable. */
  const numbered = (): Responder => {
    let call = 0;
    return (request) => {
      call += 1;
      return validAnswer(request, (meal) => ({ ...meal, title: `${meal.title} #${call}` }));
    };
  };
  /**
   * A valid answer that is a different dish each call: the title is numbered and, when the prompt
   * names the ingredients now shown (`notThese`), the meal is not made of exactly those.
   */
  const varied = (): Responder => {
    let call = 0;
    return (request) => {
      call += 1;
      const number = call;
      const data = promptDataOf(request);
      return {
        meals: data.slots.map((slot) => {
          const meal = mealAvoidingShown(data, slot);
          return { ...meal, title: `${meal.title} #${number}` };
        }),
      };
    };
  };
  /**
   * Starts every one of `runs` at once with the model held shut, waits until `answered` of them
   * have returned and `calls` model calls are waiting, then lets the model answer. Overlap
   * without a timer: the result says how many calls reached the model when the requests raced.
   */
  const holdingModel = async <T>(
    on: TestApi,
    answer: Responder,
    runs: (() => Promise<T>)[],
    expected: { answered: number; calls: number },
  ) => {
    let release!: () => void;
    const opened = new Promise<void>((resolve) => {
      release = resolve;
    });
    on.ai.respondWith(async (request) => {
      await opened;
      return answer(request);
    });
    const before = on.ai.calls.length;
    let answered = 0;
    const pending = runs.map((run) =>
      run().then((value) => {
        answered += 1;
        return value;
      }),
    );
    try {
      await vi.waitFor(() => {
        expect(answered).toBe(expected.answered);
        expect(on.ai.calls.length - before).toBe(expected.calls);
      });
    } finally {
      release();
    }
    try {
      return { value: await Promise.all(pending), requests: on.ai.calls.slice(before) };
    } finally {
      on.ai.respondWith(undefined);
    }
  };
  const tap = async (user: FixtureUser, slotIndex: number) => {
    const { status, result } = await postAnotherIdea(user, { date: DATE, slotIndex });
    if (status !== 200 || result?.status !== AnotherIdeaStatus.Ok) {
      throw new Error(`another idea failed: ${status}`);
    }
    return result.meal;
  };

  describe('a read that does not wait for the model (ideas=stored)', () => {
    const readStored = async (user: FixtureUser) => {
      const response = await user.call(
        HttpMethod.Get,
        `${ApiPath.Nutrition}?date=${DATE}&ideas=${NutritionIdeas.Stored}`,
      );
      expect(response.status).toBe(200);
      const state = nutritionStateSchema.parse(await response.json());
      if (state.status !== NutritionStatus.Ready) throw new Error(`nutrition is ${state.status}`);
      return state.meals;
    };

    it('serves the templates at once with no model call and stores no day, then the full read makes the ideas', async () => {
      const user = await foodUser(api);

      const { value: quick, requests: asked } = await withModel(api, good, () => readStored(user));

      expect(asked).toEqual([]);
      expect(quick.every(({ idea }) => idea?.source === IdeaSource.Template)).toBe(true);
      expect(await rowOf(api, user)).toBeUndefined();
      expect(await callsOf(api, user)).toEqual([]);

      const { value: full, requests: made } = await withModel(api, good, () => meals(user));
      expect(made).toHaveLength(1);
      expect(full.every(({ idea }) => idea?.source === IdeaSource.Ai)).toBe(true);
    });

    it('serves the stored ideas once the day has them, still with no model call', async () => {
      const user = await foodUser(api);
      const { value: full } = await withModel(api, good, () => meals(user));

      const { value: quick, requests: asked } = await withModel(api, good, () => readStored(user));

      expect(asked).toEqual([]);
      expect(quick).toEqual(full);
    });

    it('turns away a value other than stored with 400', async () => {
      const user = await foodUser(api);
      const response = await user.call(
        HttpMethod.Get,
        `${ApiPath.Nutrition}?date=${DATE}&ideas=everything`,
      );
      expect(response.status).toBe(400);
    });
  });

  describe('when the model answers well', () => {
    let user: FixtureUser;
    let served: NutritionMeal[];
    let requests: AiRequest<unknown>[];

    beforeAll(async () => {
      user = await foodUser(api);
      ({ value: served, requests } = await withModel(api, good, () => meals(user)));
    });

    it('serves an AI idea for every slot, labelled as AI, from one call for the whole day', () => {
      expect(requests).toHaveLength(1);
      expect(promptDataOf(requests[0]!).slots.map(({ slotIndex }) => slotIndex)).toEqual([0, 1, 2]);
      for (const meal of served) {
        expect(meal.idea).toMatchObject({ source: IdeaSource.Ai, templateId: null });
        expect(meal.idea!.title).toBeTruthy();
        expect(meal.idea!.note).toBeTruthy();
      }
    });

    it('converts household units to grams and recomputes the macros from the ingredient data', () => {
      const answer = validAnswer(requests[0]!);
      served.forEach((meal, index) => {
        const draft = answer.meals[index]!;
        expect(meal.idea!.title).toBe(draft.title);
        const expectedPortions = draft.portions.map((portion) => ({
          ingredientId: portion.ingredientId,
          grams: Math.max(
            1,
            Math.round(
              portion.units * getIngredient(portion.ingredientId)!.units[portion.unitIndex]!.grams,
            ),
          ),
        }));
        expect(meal.idea!.portions).toEqual(expectedPortions);
        const per = (key: 'kcal' | 'proteinG' | 'carbsG' | 'fatG') =>
          Math.round(
            expectedPortions.reduce(
              (sum, { ingredientId, grams }) =>
                sum + (getIngredient(ingredientId)!.per100g[key] * grams) / 100,
              0,
            ),
          );
        expect(meal.idea).toMatchObject({
          kcal: per('kcal'),
          proteinG: per('proteinG'),
          carbsG: per('carbsG'),
          fatG: per('fatG'),
        });
      });
    });

    it('logs one accepted call with the purpose, the model and no detail, and stores the day', async () => {
      const calls = await callsOf(api, user);
      expect(calls).toHaveLength(1);
      expect(calls[0]).toMatchObject({
        purpose: AiPurpose.MealIdea,
        model: FAKE_AI_MODEL,
        outcome: LlmOutcome.Accepted,
        detail: null,
      });
      const row = await rowOf(api, user);
      expect(row).toMatchObject({
        dayType: DayType.Rest,
        model: FAKE_AI_MODEL,
        promptVersion: MEAL_IDEAS_PROMPT_VERSION,
        anotherCount: 0,
        claimedAt: null,
      });
      expect(row!.inputsHash).toMatch(/^[0-9a-f]{64}$/);
      expect(row!.ideas.every((idea) => idea?.source === IdeaSource.Ai)).toBe(true);
    });

    it('serves the stored ideas on every later read with no model call', async () => {
      const { value, requests: asked } = await withModel(api, good, () => meals(user));

      expect(asked).toEqual([]);
      expect(value).toEqual(served);
      expect(await callsOf(api, user)).toHaveLength(1);
    });

    it('keeps the status of each slot beside its idea', async () => {
      const logged = await postMealLog(
        user,
        mealLogOf({ date: DATE, slotIndex: 1, status: MealLogStatus.Skipped }),
      );
      expect(logged.status).toBe(200);

      const now = await meals(user);

      expect(now.map(({ status }) => status)).toEqual([null, MealLogStatus.Skipped, null]);
      expect(now.map(({ idea }) => idea)).toEqual(served.map(({ idea }) => idea));
    });
  });

  describe('what the prompt carries', () => {
    it('is the slots, pattern, effort, language, an unlabelled avoid list and the allowed ingredients, and nothing else', async () => {
      const setup = setupOf({
        heightCm: 171.25,
        weightKg: 63.75,
        eatingPattern: EatingPattern.Pescatarian,
        cookingEffort: CookingEffort.Quick,
        allergens: [Allergen.Peanuts, Allergen.TreeNuts],
        dislikes: ['okra', 'anchovies'],
        mealsPerDay: 4,
      });
      const user = await programUser(api, { foodOnly: true });
      expect((await putSetup(user, setup)).status).toBe(200);

      const { requests } = await withModel(api, good, () => meals(user));

      expect(requests).toHaveLength(1);
      const request = requests[0]!;
      const data = promptDataOf(request);
      expect(Object.keys(data).sort()).toEqual([
        'avoid',
        'cookingEffort',
        'eatingPattern',
        'ingredients',
        'locale',
        'notThese',
        'slots',
      ]);
      expect(data.notThese).toEqual([]);
      expect(data).toMatchObject({
        locale: Locale.En,
        eatingPattern: EatingPattern.Pescatarian,
        cookingEffort: CookingEffort.Quick,
      });
      // Merged, sorted and unlabelled: English allergen names beside the dislike texts.
      expect(data.avoid).toEqual(['anchovies', 'okra', 'peanuts', 'tree nuts']);
      expect(data.slots).toHaveLength(4);
      data.slots.forEach((slot, index) => {
        expect(Object.keys(slot).sort()).toEqual([
          'carbsG',
          'kcal',
          'kind',
          'proteinG',
          'slotIndex',
        ]);
        expect(slot.slotIndex).toBe(index);
        expect(slot.kind).toBe(mealSlots(4)[index]!.slot);
      });
      expect(data.ingredients.map(({ id }) => id)).toEqual(
        allowedIngredients({
          pattern: EatingPattern.Pescatarian,
          allergens: [Allergen.Peanuts, Allergen.TreeNuts],
          dislikes: ['okra', 'anchovies'],
        }).map(({ id }) => id),
      );
      for (const { id } of data.ingredients) {
        const ingredient = getIngredient(id)!;
        expect(ingredient.allergens).not.toContain(Allergen.Peanuts);
        expect(ingredient.allergens).not.toContain(Allergen.TreeNuts);
        expect(ingredient.origin).not.toBe(Origin.Meat);
      }
      expect(data.ingredients.map(({ id }) => id)).not.toContain('peanut-butter');
      expect(data.ingredients.map(({ id }) => id)).not.toContain('anchovies-canned-oil');
      for (const ingredient of data.ingredients) {
        expect(ingredient.units.length).toBeGreaterThan(0);
        expect(ingredient.units.map(({ index }) => index)).toEqual(
          ingredient.units.map((_, index) => index),
        );
      }

      const prompt = request.prompt.toLowerCase();
      for (const secret of [
        user.userId,
        String(new Date().getFullYear() - 30),
        '171.25',
        '63.75',
        'male',
        DATE,
        '2026',
        'allerg',
        'intoleran',
        'hard day',
        'hard activity',
        'hard session',
        'goal',
        'screening',
        'check-in',
        'doctor',
        'diabet',
        'weigh',
      ]) {
        expect(prompt).not.toContain(secret);
      }
    });

    it('names ingredients and units in the person’s language', async () => {
      const user = await programUser(api, { submission: { locale: Locale.El } });
      expect((await putSetup(user, setupOf())).status).toBe(200);

      const { requests } = await withModel(api, good, () => meals(user));

      const data = promptDataOf(requests[0]!);
      expect(data.locale).toBe(Locale.El);
      for (const { id, name, units } of data.ingredients) {
        const ingredient = getIngredient(id)!;
        expect(name).toBe(ingredient.names.el);
        expect(units.map((unit) => unit.name)).toEqual(
          ingredient.units.map((unit) => unit.names.el.one),
        );
      }
    });
  });

  describe('validators, retries and fallback', () => {
    const PEANUT = INGREDIENTS.find((ingredient) =>
      ingredient.allergens.includes(Allergen.Peanuts),
    )!;
    const swapSecond =
      (ingredientId: string, units = 1) =>
      (meal: AnswerMeal): AnswerMeal => ({
        ...meal,
        portions: [meal.portions[0]!, { ingredientId, units, unitIndex: 0 }],
      });
    const cases: {
      name: string;
      setup?: Parameters<typeof setupOf>[0];
      damage: (meal: AnswerMeal) => AnswerMeal;
      code: string;
    }[] = [
      {
        name: 'an allergen ingredient id',
        setup: { allergens: [Allergen.Peanuts] },
        damage: swapSecond(PEANUT.id),
        code: 'allergen',
      },
      {
        name: 'a supplement in the title (English)',
        damage: (meal) => ({ ...meal, title: 'Protein powder shake with banana' }),
        code: 'never-advise',
      },
      {
        name: 'a supplement in the title (Greek)',
        damage: (meal) => ({ ...meal, title: 'Σκόνη πρωτεΐνης με μπανάνα' }),
        code: 'never-advise',
      },
      {
        name: 'a supplement in the note',
        damage: (meal) => ({ ...meal, note: 'Add a scoop of creatine for energy.' }),
        code: 'never-advise',
      },
      {
        name: 'a disease claim in the note (Greek)',
        damage: (meal) => ({ ...meal, note: 'Θεραπεύει τον διαβήτη.' }),
        code: 'never-advise',
      },
      {
        name: 'protein far below the slot target',
        damage: (meal) => ({
          ...meal,
          portions: [
            { ingredientId: 'banana', units: 1, unitIndex: 0 },
            { ingredientId: 'rice-white-cooked', units: 1, unitIndex: 0 },
          ],
        }),
        code: 'protein-low',
      },
      {
        name: 'protein far above the slot target',
        damage: (meal) => ({
          ...meal,
          portions: [
            { ingredientId: 'chicken-breast-cooked', units: 20, unitIndex: 0 },
            { ingredientId: 'egg-boiled', units: 20, unitIndex: 0 },
          ],
        }),
        code: 'protein-high',
      },
      {
        name: 'an estimate far from the target',
        damage: (meal) => ({ ...meal, proteinEstimateG: 3 }),
        code: 'estimate-off',
      },
      {
        name: 'an ingredient outside the catalogue',
        damage: swapSecond('moon-cheese'),
        code: 'unknown-ingredient',
      },
      {
        name: 'a duplicate ingredient',
        damage: (meal) => swapSecond(meal.portions[0]!.ingredientId)(meal),
        code: 'duplicate',
      },
      {
        name: 'a disliked ingredient',
        setup: { dislikes: ['anchovies'] },
        damage: swapSecond('anchovies-canned-oil'),
        code: 'dislike',
      },
      {
        name: 'an ingredient the eating pattern excludes',
        setup: { eatingPattern: EatingPattern.Vegan },
        damage: swapSecond('chicken-breast-cooked'),
        code: 'origin',
      },
      {
        name: 'too few portions',
        damage: (meal) => ({ ...meal, portions: [meal.portions[0]!] }),
        code: 'portion-count',
      },
      {
        name: 'an empty note',
        damage: (meal) => ({ ...meal, note: '   ' }),
        code: 'text-empty',
      },
    ];

    it.each(cases)(
      'rejects $name, retries to 3 attempts, keeps the other slots’ valid ideas and serves the template',
      async ({ setup, damage, code }) => {
        const user = await foodUser(api, setup);
        const baseline = await templatesOf(user);

        const { value: served, requests } = await withModel(
          api,
          (request) =>
            validAnswer(request, (meal, slot) => (slot.slotIndex === 0 ? damage(meal) : meal)),
          () => meals(user),
        );

        expect(requests).toHaveLength(3);
        const calls = await callsOf(api, user);
        expect(calls.map(({ outcome, detail }) => [outcome, detail])).toEqual([
          [LlmOutcome.Rejected, code],
          [LlmOutcome.Rejected, code],
          [LlmOutcome.Rejected, code],
        ]);
        expect(served[0]).toEqual(baseline[0]);
        expect(served[0]!.idea!.source).toBe(IdeaSource.Template);
        expect(served.slice(1).every(isAi)).toBe(true);
      },
    );

    it('serves every template when the answer breaks the schema, and logs the calls as failed', async () => {
      const user = await foodUser(api);
      const baseline = await templatesOf(user);

      const { value: served, requests } = await withModel(
        api,
        () => ({ meals: 'not a list' }),
        () => meals(user),
      );

      expect(requests).toHaveLength(3);
      expect((await callsOf(api, user)).map(({ outcome, detail }) => [outcome, detail])).toEqual(
        Array(3).fill([LlmOutcome.Failed, AiCallFailure.Malformed]),
      );
      expect(served).toEqual(baseline);
      expect(await rowOf(api, user)).toMatchObject({ model: null });
    });

    it('serves every template when the answer misses slots, and when the provider errors', async () => {
      const missing = await foodUser(api);
      const baselineMissing = await templatesOf(missing);
      const { value: servedMissing } = await withModel(
        api,
        () => ({ meals: [] }),
        () => meals(missing),
      );
      expect(servedMissing).toEqual(baselineMissing);
      expect((await callsOf(api, missing)).map(({ detail }) => detail)).toEqual(
        Array(3).fill('schema'),
      );

      const down = await foodUser(api);
      const baselineDown = await templatesOf(down);
      const { value: servedDown, requests } = await withModel(
        api,
        () => {
          throw new Error('model down');
        },
        () => meals(down),
      );
      expect(requests).toHaveLength(3);
      expect(servedDown).toEqual(baselineDown);
      expect((await callsOf(api, down)).every(({ outcome }) => outcome === LlmOutcome.Failed)).toBe(
        true,
      );
    });

    it('does not ask again on the next read after the model failed: the row says so', async () => {
      const user = await foodUser(api);
      await withModel(
        api,
        () => {
          throw new Error('model down');
        },
        () => meals(user),
      );

      const { requests } = await withModel(api, good, () => meals(user));

      expect(requests).toEqual([]);
      expect(await callsOf(api, user)).toHaveLength(3);
      expect(await rowOf(api, user)).toMatchObject({ model: null });
    });

    it('uses the retry’s answer when the first is refused and the second is valid', async () => {
      const user = await foodUser(api);
      let answers = 0;

      const { value: served, requests } = await withModel(
        api,
        (request) => {
          answers += 1;
          return validAnswer(request, (meal) =>
            answers === 1 ? { ...meal, title: 'Creatine pancakes' } : meal,
          );
        },
        () => meals(user),
      );

      expect(requests).toHaveLength(2);
      expect(served.every(isAi)).toBe(true);
      expect((await callsOf(api, user)).map(({ outcome }) => outcome)).toEqual([
        LlmOutcome.Rejected,
        LlmOutcome.Accepted,
      ]);
    });

    it('keeps the valid slots of the attempt with the most of them', async () => {
      const user = await foodUser(api);
      const baseline = await templatesOf(user);
      let call = 0;

      const { value: served } = await withModel(
        api,
        (request) => {
          call += 1;
          // Attempt 1: only slot 0 is valid. Attempt 2: slots 1 and 2. Attempt 3: nothing.
          const validSlots = call === 1 ? [0] : call === 2 ? [1, 2] : [];
          return validAnswer(request, (meal, slot) =>
            validSlots.includes(slot.slotIndex)
              ? { ...meal, title: `Attempt ${call}` }
              : { ...meal, title: 'Fish oil bowl' },
          );
        },
        () => meals(user),
      );

      expect(served[0]).toEqual(baseline[0]);
      expect(served[1]!.idea).toMatchObject({ source: IdeaSource.Ai, title: 'Attempt 2' });
      expect(served[2]!.idea).toMatchObject({ source: IdeaSource.Ai, title: 'Attempt 2' });
      expect(await callsOf(api, user)).toHaveLength(3);
    });

    it('never stores answer text in the call log', async () => {
      const user = await foodUser(api);
      await withModel(
        api,
        (request) =>
          validAnswer(request, (meal) => ({ ...meal, title: 'Zzyzx supplement powder' })),
        () => meals(user),
      );

      const rows = JSON.stringify(await callsOf(api, user));
      expect(rows).not.toContain('Zzyzx');
      expect(rows).not.toContain('powder');
    });
  });

  describe('regeneration', () => {
    it('remakes only the unlogged slots when the day type changes, and stores the new type', async () => {
      const user = await foodUser(api);
      const responder = numbered();
      const { value: first } = await withModel(api, responder, () => meals(user));
      expect((await postMealLog(user, mealLogOf({ date: DATE, slotIndex: 0 }))).status).toBe(200);
      expect((await postActivity(user, activityOf(DATE))).status).toBe(200);

      const { value: after, requests } = await withModel(api, responder, () => meals(user));

      expect(requests).toHaveLength(1);
      expect(promptDataOf(requests[0]!).slots.map(({ slotIndex }) => slotIndex)).toEqual([1, 2]);
      expect(after[0]!.idea).toEqual(first[0]!.idea);
      expect(after[1]!.idea!.title).not.toBe(first[1]!.idea!.title);
      expect(after[2]!.idea!.title).not.toBe(first[2]!.idea!.title);
      expect(after.every(isAi)).toBe(true);
      expect((await rowOf(api, user))!.dayType).toBe(DayType.Activity);
      const again = await withModel(api, responder, () => meals(user));
      expect(again.requests).toEqual([]);
      expect(again.value).toEqual(after);
    });

    it('does not regenerate when nothing the ideas depend on changed', async () => {
      const user = await foodUser(api);
      await withModel(api, good, () => meals(user));
      await postMealLog(user, mealLogOf({ date: DATE, slotIndex: 2, status: MealLogStatus.Ate }));

      const { requests } = await withModel(api, good, () => meals(user));

      expect(requests).toEqual([]);
    });

    it('remakes the unlogged slots when the food setup changes', async () => {
      const user = await foodUser(api);
      const responder = numbered();
      const { value: first } = await withModel(api, responder, () => meals(user));

      expect((await putSetup(user, setupOf({ dislikes: ['okra'] }))).status).toBe(200);
      const { value: after, requests } = await withModel(api, responder, () => meals(user));

      expect(requests).toHaveLength(1);
      expect(promptDataOf(requests[0]!).avoid).toEqual(['okra']);
      expect(after.map(({ idea }) => idea!.title)).not.toEqual(
        first.map(({ idea }) => idea!.title),
      );
    });

    it('never shows an avoided ingredient on a logged slot: the stored idea gives way to the template', async () => {
      const user = await foodUser(api);
      await withModel(
        api,
        (request) => {
          const data = promptDataOf(request);
          return {
            meals: data.slots.map((slot) =>
              slot.slotIndex === 0
                ? validMeal(data, slot, ['egg-boiled', 'banana'])
                : validMeal(data, slot),
            ),
          };
        },
        () => meals(user),
      );
      const before = await meals(user);
      expect(before[0]!.idea!.portions.map(({ ingredientId }) => ingredientId)).toContain(
        'egg-boiled',
      );
      await postMealLog(user, mealLogOf({ date: DATE, slotIndex: 0 }));

      expect((await putSetup(user, setupOf({ allergens: [Allergen.Eggs] }))).status).toBe(200);
      const { value: after } = await withModel(api, good, () => meals(user));

      for (const meal of after) {
        for (const { ingredientId } of meal.idea!.portions) {
          expect(getIngredient(ingredientId)!.allergens).not.toContain(Allergen.Eggs);
        }
      }
      expect(after[0]!.idea!.source).toBe(IdeaSource.Template);
      expect(after.slice(1).every(isAi)).toBe(true);
    });
  });

  describe('one generation per day and the dates that may make one', () => {
    it('makes one call for simultaneous opens of a new day, however slow the model is', async () => {
      const user = await foodUser(api);

      const { value, requests } = await holdingModel(
        api,
        good,
        Array.from({ length: 4 }, () => () => meals(user)),
        // Three opens lose the claim and answer with templates; the winner waits for the model.
        { answered: 3, calls: 1 },
      );

      expect(requests).toHaveLength(1);
      expect(value.every((served) => served.length === 3)).toBe(true);
      expect(await callsOf(api, user)).toHaveLength(1);
      expect((await meals(user)).every(isAi)).toBe(true);
    });

    it('serves templates to the opens that lose the claim while the winner waits, and never calls the model for them', async () => {
      const user = await foodUser(api);
      const baseline = await templatesOf(user);
      let release!: () => void;
      const opened = new Promise<void>((resolve) => {
        release = resolve;
      });
      api.ai.respondWith(async (request) => {
        await opened;
        return validAnswer(request);
      });
      const before = api.ai.calls.length;
      try {
        const winner = meals(user);
        await vi.waitFor(() => expect(api.ai.calls.length).toBe(before + 1));
        const claimed = (await rowOf(api, user))!;
        expect(claimed.claimedAt).not.toBeNull();
        expect(claimed.ideas.every((idea) => idea === null)).toBe(true);

        const losers = await Promise.all([meals(user), meals(user), meals(user)]);
        release();
        const served = await winner;

        expect(losers).toEqual([baseline, baseline, baseline]);
        expect(api.ai.calls.length).toBe(before + 1);
        expect(served.every(isAi)).toBe(true);
      } finally {
        release();
        api.ai.respondWith(undefined);
      }
      expect(await rowOf(api, user)).toMatchObject({ claimedAt: null, model: FAKE_AI_MODEL });
      expect(await callsOf(api, user)).toHaveLength(1);
    });

    it('takes over a claim that never settled once it has expired, and leaves a live one alone', async () => {
      const user = await foodUser(api);
      await withModel(
        api,
        () => {
          throw new Error('model down');
        },
        () => meals(user),
      );
      const claimAt = (at: Date) =>
        api.db
          .update(mealIdeaDay)
          .set({ claimedAt: at })
          .where(eq(mealIdeaDay.userId, user.userId));

      await claimAt(new Date(NOW.getTime() - 1000));
      const live = await withModel(api, good, () => meals(user));
      expect(live.requests).toEqual([]);
      expect(live.value.every(isTemplate)).toBe(true);

      await claimAt(new Date(NOW.getTime() - MEAL_IDEAS_CLAIM_TTL_MS - 1000));
      const taken = await withModel(api, good, () => meals(user));
      expect(taken.requests).toHaveLength(1);
      expect(taken.value.every(isAi)).toBe(true);
      expect((await rowOf(api, user))!.claimedAt).toBeNull();
    });

    it('gives the claim back when the model cannot be reached, so nothing is stored', async () => {
      const own = await ownApi({ aiLimits: { userCallsPerDay: 0 } });
      const user = await foodUser(own);

      const { value, requests } = await withModel(own, good, () => meals(user));

      expect(requests).toEqual([]);
      expect(value.every(isTemplate)).toBe(true);
      expect(await rowOf(own, user)).toBeUndefined();
    });

    it('makes AI ideas and a row only for yesterday, today and tomorrow; any other date gets templates', async () => {
      const user = await foodUser(api);
      const outside = ['1970-01-01', '2026-11-27', '2026-11-28'];
      const inside = ['2026-11-29', '2026-11-30', '2026-12-01'];

      for (const date of outside) {
        const { value, requests } = await withModel(api, good, () => meals(user, date));
        expect(requests).toEqual([]);
        expect(value).toEqual(await templatesOf(user, date));
        expect(await rowOf(api, user, date)).toBeUndefined();
      }
      expect(await callsOf(api, user)).toEqual([]);

      for (const date of inside) {
        const { value, requests } = await withModel(api, good, () => meals(user, date));
        expect(requests).toHaveLength(1);
        expect(value.every(isAi)).toBe(true);
        expect(await rowOf(api, user, date)).toBeDefined();
      }
    });

    it('refuses another idea for a date outside that window and stores nothing', async () => {
      const user = await foodUser(api);

      const { value, requests } = await withModel(api, good, () =>
        postAnotherIdea(user, { date: '1970-01-01', slotIndex: 0 }),
      );

      expect(value.status).toBe(400);
      expect(requests).toEqual([]);
      expect(await rowOf(api, user, '1970-01-01')).toBeUndefined();
    });
  });

  describe('another idea', () => {
    it('asks the AI for the first three taps of the day, then rotates templates and never repeats a dish', async () => {
      const user = await foodUser(api);
      const responder = varied();
      await withModel(api, responder, () => meals(user));
      const first = (await meals(user))[1]!;

      const { value: aiTaps, requests } = await withModel(api, responder, async () => [
        await tap(user, 1),
        await tap(user, 1),
        await tap(user, 1),
      ]);

      expect(requests).toHaveLength(MEAL_IDEAS_ANOTHER_PER_DAY);
      for (const request of requests) {
        expect(promptDataOf(request).slots.map(({ slotIndex }) => slotIndex)).toEqual([1]);
      }
      expect(aiTaps.every(isAi)).toBe(true);
      expect(new Set([first, ...aiTaps].map(({ idea }) => idea!.title)).size).toBe(4);
      expect((await rowOf(api, user))!.anotherCount).toBe(MEAL_IDEAS_ANOTHER_PER_DAY);

      const { value: templateTaps, requests: later } = await withModel(api, responder, async () => [
        await tap(user, 1),
        await tap(user, 1),
        await tap(user, 1),
      ]);

      expect(later).toEqual([]);
      expect(templateTaps.every(isTemplate)).toBe(true);
      const ids = templateTaps.map(({ idea }) => idea!.templateId!);
      expect(new Set(ids).size).toBe(3);
      const others = (await meals(user))
        .filter((_, index) => index !== 1)
        .map(({ idea }) => idea!.templateId);
      for (const id of ids.slice(0, -1)) expect(getTemplate(id)!.slot).toBe(MealSlot.Lunch);
      expect(others).not.toContain(ids.at(-1));
      const shown = (await meals(user))[1]!;
      expect(shown.idea).toEqual(templateTaps.at(-1)!.idea);
      expect(await callsOf(api, user)).toHaveLength(1 + MEAL_IDEAS_ANOTHER_PER_DAY);
    });

    it('counts a tap that reached the AI even when the model failed, and serves a template', async () => {
      const user = await foodUser(api);
      await withModel(api, good, () => meals(user));
      const before = (await meals(user))[2]!;

      const { value: meal, requests } = await withModel(
        api,
        () => {
          throw new Error('model down');
        },
        () => tap(user, 2),
      );

      expect(requests).toHaveLength(3);
      expect(isTemplate(meal)).toBe(true);
      expect(meal.idea!.templateId).toBeTruthy();
      expect(meal.idea).not.toEqual(before.idea);
      expect((await rowOf(api, user))!.anotherCount).toBe(1);
    });

    it('takes the day’s slots atomically: simultaneous taps make three calls however many arrive', async () => {
      const user = await foodUser(api);
      await withModel(api, good, () => meals(user));

      const { value, requests } = await holdingModel(
        api,
        varied(),
        Array.from({ length: 5 }, () => () => tap(user, 1)),
        // Two taps find the day's slots taken and answer with a template; three wait for the model.
        { answered: 2, calls: MEAL_IDEAS_ANOTHER_PER_DAY },
      );

      expect(requests).toHaveLength(MEAL_IDEAS_ANOTHER_PER_DAY);
      expect(value.filter(isAi)).toHaveLength(MEAL_IDEAS_ANOTHER_PER_DAY);
      expect(value.filter(isTemplate)).toHaveLength(2);
      expect((await rowOf(api, user))!.anotherCount).toBe(MEAL_IDEAS_ANOTHER_PER_DAY);
    });

    it('names the ingredients now shown in the prompt of a single-slot call', async () => {
      const user = await foodUser(api);
      await withModel(api, good, () => meals(user));
      const shown = (await meals(user))[1]!;

      const { requests } = await withModel(api, varied(), () => tap(user, 1));

      expect(requests).toHaveLength(1);
      expect(promptDataOf(requests[0]!).notThese).toEqual(
        shown.idea!.portions.map(({ ingredientId }) => ingredientId).sort(),
      );
    });

    it('counts an answer that is the dish already shown as refused, retries, and serves a template when it keeps coming back', async () => {
      const user = await foodUser(api);
      await withModel(api, good, () => meals(user));
      const shown = (await meals(user))[1]!;

      const { value: meal, requests } = await withModel(api, good, () => tap(user, 1));

      expect(requests).toHaveLength(3);
      expect(isTemplate(meal)).toBe(true);
      expect(meal.idea).not.toEqual(shown.idea);
      expect(
        (await callsOf(api, user)).slice(1).map(({ outcome, detail }) => [outcome, detail]),
      ).toEqual(Array(3).fill([LlmOutcome.Rejected, AnotherIdeaProblem.SameAsShown]));
      expect((await rowOf(api, user))!.anotherCount).toBe(1);
    });

    it('also refuses a different set of ingredients under the same title, then accepts a new dish on the retry', async () => {
      const user = await foodUser(api);
      await withModel(api, good, () => meals(user));
      const shown = (await meals(user))[1]!;
      let answers = 0;

      const { value: meal, requests } = await withModel(
        api,
        (request) => {
          answers += 1;
          const data = promptDataOf(request);
          return {
            meals: data.slots.map((slot) => {
              const other = mealAvoidingShown(data, slot);
              return answers === 1
                ? { ...other, title: shown.idea!.title!.toUpperCase() }
                : { ...other, title: 'A fresh dish' };
            }),
          };
        },
        () => tap(user, 1),
      );

      expect(requests).toHaveLength(2);
      expect(meal.idea).toMatchObject({ source: IdeaSource.Ai, title: 'A fresh dish' });
      expect((await callsOf(api, user)).slice(1).map(({ detail }) => detail)).toEqual([
        AnotherIdeaProblem.SameAsShown,
        null,
      ]);
    });

    it('refuses a slot with a meal logged: the idea behind it never changes, with no model call and no count', async () => {
      const user = await foodUser(api);
      await withModel(api, good, () => meals(user));
      const before = (await meals(user))[1]!;
      expect((await postMealLog(user, mealLogOf({ date: DATE, slotIndex: 1 }))).status).toBe(200);

      const { value, requests } = await withModel(api, varied(), () =>
        postAnotherIdea(user, { date: DATE, slotIndex: 1 }),
      );

      expect(requests).toEqual([]);
      expect(value).toEqual({
        status: 422,
        result: { status: AnotherIdeaStatus.Rejected, reason: AnotherIdeaRejection.SlotLogged },
      });
      expect((await meals(user))[1]!.idea).toEqual(before.idea);
      expect((await rowOf(api, user))!.anotherCount).toBe(0);
    });

    it('is refused for a slot the day does not have, a bad body or a day too far ahead', async () => {
      const user = await foodUser(api);

      expect((await postAnotherIdea(user, { date: DATE, slotIndex: 3 })).status).toBe(400);
      expect((await postAnotherIdea(user, { date: DATE, slotIndex: 9 })).status).toBe(400);
      expect((await postAnotherIdea(user, { date: DATE, slotIndex: -1 })).status).toBe(400);
      expect((await postAnotherIdea(user, { date: 'soon', slotIndex: 0 })).status).toBe(400);
      expect((await postAnotherIdea(user, { date: '2027-06-01', slotIndex: 0 })).status).toBe(400);
      expect((await postAnotherIdea(user, {})).status).toBe(400);
    });

    it('is a 422 result for a person whose Screening turned Nutrition off, and for one whose Meals is locked, with no model call', async () => {
      const off = await programUser(api, {
        foodOnly: true,
        yes: [ScreeningQuestion.EatingDisorder],
      });
      const locked = await programUser(api, { foodOnly: true });

      const { value, requests } = await withModel(api, good, async () => ({
        off: await postAnotherIdea(off, { date: DATE, slotIndex: 0 }),
        locked: await postAnotherIdea(locked, { date: DATE, slotIndex: 0 }),
      }));

      expect(requests).toEqual([]);
      expect(value.off).toEqual({
        status: 422,
        result: { status: AnotherIdeaStatus.Rejected, reason: AnotherIdeaRejection.NutritionOff },
      });
      expect(value.locked).toEqual({
        status: 422,
        result: { status: AnotherIdeaStatus.Rejected, reason: AnotherIdeaRejection.Locked },
      });
      expect(await rowOf(api, off)).toBeUndefined();
      expect(await rowOf(api, locked)).toBeUndefined();
    });

    it('needs a signed-in person', async () => {
      const user = await foodUser(api);

      const response = await user.call(
        HttpMethod.Post,
        '/nutrition/another-idea',
        { slotIndex: 0 },
        false,
      );

      expect(response.status).toBe(401);
    });
  });

  describe('caps and the kill switch', () => {
    it('stops asking after the person’s calls today and serves templates with no retry loop', async () => {
      const own = await ownApi({ aiLimits: { userCallsPerDay: 2 } });
      const user = await foodUser(own);

      const responder = varied();
      await withModel(own, responder, () => meals(user));
      const taps = await withModel(own, responder, async () => [
        await tap(user, 0),
        await tap(user, 0),
      ]);

      expect(taps.requests).toHaveLength(1);
      expect(await callsOf(own, user)).toHaveLength(2);
      expect(isAi(taps.value[0]!)).toBe(true);
      expect(isTemplate(taps.value[1]!)).toBe(true);
      expect((await rowOf(own, user))!.anotherCount).toBe(1);
    });

    it('shares the daily allowance with the other AI purposes: used up, a read serves templates and stores nothing', async () => {
      const user = await foodUser(api);
      const baseline = await templatesOf(user);
      const pseudonym = await pseudonymizeUser(TEST_ENCRYPTION_KEY, user.userId);
      await api.db.insert(llmCall).values(
        Array.from({ length: 15 }, () => ({
          at: NOW,
          userPseudonym: pseudonym,
          purpose: AiPurpose.SessionPicks,
          model: FAKE_AI_MODEL,
          inputTokens: 0,
          outputTokens: 0,
          costMicroUsd: 0,
          outcome: LlmOutcome.Accepted,
          detail: null,
        })),
      );

      const { value: served, requests } = await withModel(api, good, () => meals(user));

      expect(requests).toEqual([]);
      expect(served).toEqual(baseline);
      expect(await rowOf(api, user)).toBeUndefined();
      expect(await callsOf(api, user)).toHaveLength(15);
    });

    it('falls back to templates for everyone once the month’s spend reaches the kill-switch share', async () => {
      const own = await ownApi({ aiLimits: { monthlyCapMicroUsd: 1000, killSwitchShare: 0.5 } });
      await own.db.insert(llmCall).values({
        at: NOW,
        userPseudonym: null,
        purpose: AiPurpose.SessionPicks,
        model: FAKE_AI_MODEL,
        inputTokens: 0,
        outputTokens: 0,
        costMicroUsd: 600,
        outcome: LlmOutcome.Accepted,
        detail: null,
      });
      const user = await foodUser(own);

      const { value: served, requests } = await withModel(own, good, () => meals(user));
      const tapped = await withModel(own, good, () => tap(user, 0));

      expect(requests).toEqual([]);
      expect(tapped.requests).toEqual([]);
      expect(served.every(isTemplate)).toBe(true);
      expect(isTemplate(tapped.value)).toBe(true);
      expect(await callsOf(own, user)).toEqual([]);
      expect((await rowOf(own, user))!.anotherCount).toBe(0);
    });
  });

  describe('Phase A: the unavailable provider', () => {
    it('serves ticket 17’s templates with no call, no log row and no stored day', async () => {
      const user = await foodUser(phaseA);

      const served = await templatesOf(user);

      expect(served.every(isTemplate)).toBe(true);
      expect(served.every(({ idea }) => idea!.title === null && idea!.note === null)).toBe(true);
      expect(await callsOf(phaseA, user)).toEqual([]);
      expect(await rowOf(phaseA, user)).toBeUndefined();
      expect(phaseA.ai.calls).toEqual([]);
    });

    it('rotates templates on another idea, remembers the choice, and still makes no call', async () => {
      const user = await foodUser(phaseA);
      const baseline = await templatesOf(user);

      const taps = [];
      for (let index = 0; index < 7; index += 1) taps.push(await tap(user, 0));
      const ids = [baseline[0]!, ...taps].map(({ idea }) => idea!.templateId!);

      expect(ids.slice(1).every((id, index) => id !== ids[index])).toBe(true);
      expect(new Set(ids.slice(0, 3)).size).toBe(3);
      expect(taps.every(isTemplate)).toBe(true);
      expect((await templatesOf(user))[0]!.idea).toEqual(taps.at(-1)!.idea);
      expect(await callsOf(phaseA, user)).toEqual([]);
      expect(await rowOf(phaseA, user)).toMatchObject({ anotherCount: 0, model: null });
    });
  });

  describe('data handling', () => {
    it('keeps a person’s ideas away from everyone else', async () => {
      const owner = await foodUser(api);
      const other = await foodUser(api);
      await withModel(api, good, () => meals(owner));
      const row = (await rowOf(api, owner))!;

      const seen = await withUser(api.db, other.userId, (tx) => tx.select().from(mealIdeaDay));
      expect(seen.every(({ userId }) => userId !== owner.userId)).toBe(true);
      const updated = await withUser(api.db, other.userId, (tx) =>
        tx
          .update(mealIdeaDay)
          .set({ model: 'taken' })
          .where(eq(mealIdeaDay.userId, owner.userId))
          .returning(),
      );
      expect(updated).toEqual([]);
      await expect(
        withUser(api.db, other.userId, (tx) =>
          tx.insert(mealIdeaDay).values({
            userId: owner.userId,
            date: '2026-11-01',
            dayType: row.dayType,
            inputsHash: row.inputsHash,
            ideas: [],
            promptVersion: row.promptVersion,
          }),
        ),
      ).rejects.toMatchObject({ cause: { code: PG_INSUFFICIENT_PRIVILEGE } });
      expect(await rowOf(api, owner)).toEqual(row);
      expect((await meals(other)).every((meal) => meal.idea !== null)).toBe(true);
    });

    it('forces row-level security on the table', async () => {
      const rows = await queryRows<{ relforcerowsecurity: boolean }>(
        api.db,
        sql`select relforcerowsecurity from pg_class where relname = 'meal_idea_day'`,
      );

      expect(rows).toEqual([{ relforcerowsecurity: true }]);
    });

    it('lets the app role delete only a claim nothing settled, never a stored day', async () => {
      const user = await foodUser(api);
      await withModel(api, good, () => meals(user));
      const row = (await rowOf(api, user))!;
      const remove = () =>
        withUser(api.db, user.userId, (tx) =>
          tx
            .delete(mealIdeaDay)
            .where(eq(mealIdeaDay.userId, user.userId))
            .returning({ date: mealIdeaDay.date }),
        );

      expect(await remove()).toEqual([]);
      expect(await rowOf(api, user)).toEqual(row);

      await api.db
        .update(mealIdeaDay)
        .set({ claimedAt: NOW })
        .where(eq(mealIdeaDay.userId, user.userId));
      expect(await remove()).toHaveLength(1);
      expect(await rowOf(api, user)).toBeUndefined();
    });

    it('includes every stored day in the export', async () => {
      const user = await foodUser(api);
      await withModel(api, good, () => meals(user));
      await tap(user, 0);

      const response = await user.call(HttpMethod.Get, ApiPath.MeExport);
      const exported = userExportSchema.parse(await response.json());

      expect(exported.mealIdeaDays).toHaveLength(1);
      const [day] = exported.mealIdeaDays;
      expect(day).toMatchObject({
        date: DATE,
        dayType: DayType.Rest,
        promptVersion: MEAL_IDEAS_PROMPT_VERSION,
        model: FAKE_AI_MODEL,
        anotherCount: 1,
      });
      expect(day!.ideas).toHaveLength(3);
      // The 'another idea' tap ran with no model, so slot 0 holds a template; the rest stay AI.
      expect(day!.ideas[0]?.source).toBe(IdeaSource.Template);
      expect(day!.ideas.slice(1).every((idea) => idea?.source === IdeaSource.Ai)).toBe(true);
    });

    it('removes the stored days with the account, and no one else’s', async () => {
      const user = await foodUser(api);
      const bystander = await foodUser(api);
      await withModel(api, good, () => meals(user));
      await withModel(api, good, () => meals(bystander));
      expect(await rowOf(api, user)).toBeDefined();

      const response = await user.call(HttpMethod.Delete, ApiPath.Me);

      expect(response.status).toBe(204);
      expect(await rowOf(api, user)).toBeUndefined();
      expect(await rowOf(api, bystander)).toBeDefined();
    });

    it('keeps health data out of every log line, error body and call-log row, even a dislike in the prompt', async () => {
      const lines: string[] = [];
      const own = await ownApi({ log: (line) => lines.push(line) });
      const secret = 'SENTINEL-DISLIKE-xq7';
      const user = await programUser(own, { foodOnly: true });
      lines.length = 0;
      expect((await putSetup(user, setupOf({ dislikes: [secret] }))).status).toBe(200);

      const { requests } = await withModel(
        own,
        (request) => validAnswer(request, (meal) => ({ ...meal, title: 'Protein powder shake' })),
        () => meals(user),
      );
      const bodies = [
        await (
          await user.call(HttpMethod.Post, '/nutrition/another-idea', { slotIndex: 7 })
        ).text(),
        await (
          await user.call(HttpMethod.Post, `/nutrition/another-idea?q=${secret}`, {
            date: secret,
            slotIndex: secret,
          })
        ).text(),
      ];

      expect(requests.length).toBeGreaterThan(0);
      expect(promptDataOf(requests[0]!).avoid).toEqual([secret]);
      expect(lines.join('\n')).not.toContain(secret);
      expect(bodies.join('\n')).not.toContain(secret);
      expect(JSON.stringify(await own.db.select().from(llmCall))).not.toContain(secret);
    });
  });
});
