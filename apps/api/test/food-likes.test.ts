import {
  ApiPath,
  HttpMethod,
  NutritionSubpath,
  foodLikesSchema,
  nutritionPath,
  userExportSchema,
} from '@stamina/contracts';
import { getIngredient, ScreeningQuestion } from '@stamina/domain';
import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { unavailableAiProvider } from '../src/ai/index.ts';
import { profile } from '../src/db/schema.ts';
import { ApiErrorCode } from '../src/enums/api-error-code.ts';
import { EXERCISE_DATA_DIR } from '../src/exercises/node.ts';
import { foodUser, getReady, setupOf } from './support/nutrition-fixtures.ts';
import { programUser } from './support/program-fixtures.ts';
import { screeningSubmission, type FixtureUser, type TestApi } from './support/safety-fixtures.ts';
import { createScratchDatabase, type ScratchDatabase } from './support/scratch-database.ts';
import { startTestApi } from './support/test-api.ts';

const TODAY = '2026-11-12';
const NOW = new Date(`${TODAY}T12:00:00.000Z`);
const PATH = nutritionPath(NutritionSubpath.Likes);

describe('Food likes after the Unlock Meals setup', () => {
  let api: TestApi;
  let scratch: ScratchDatabase;

  beforeAll(async () => {
    scratch = await createScratchDatabase(EXERCISE_DATA_DIR);
    api = await startTestApi({
      databaseUrl: scratch.url,
      now: () => NOW,
      aiProvider: unavailableAiProvider,
    });
  });
  afterAll(async () => {
    await api.close();
    await scratch.drop();
  });

  const put = (user: FixtureUser, body: unknown) => user.call(HttpMethod.Put, PATH, body);
  const ingredientsOf = (day: Awaited<ReturnType<typeof getReady>>) =>
    day.meals.flatMap(({ idea }) => idea?.portions.map((p) => p.ingredientId) ?? []);

  it('replaces the list, trimmed, and shows it in the setup beside the dislikes', async () => {
    const user = await foodUser(api, { dislikes: ['olives'] });

    const response = await put(user, { likes: ['  salmon ', 'oats'] });

    expect(response.status).toBe(200);
    expect(foodLikesSchema.parse(await response.json())).toEqual({ likes: ['salmon', 'oats'] });
    expect(await getReady(user, TODAY)).toMatchObject({
      setup: { ...setupOf({ dislikes: ['olives'] }), likes: ['salmon', 'oats'] },
    });
    expect((await put(user, { likes: [] })).status).toBe(200);
    expect((await getReady(user, TODAY)).setup.likes).toEqual([]);
  });

  it('leans the meal ideas toward a liked food', async () => {
    const user = await foodUser(api);
    const before = await getReady(user, TODAY);
    const unseen = [
      'salmon',
      'tuna',
      'lentils',
      'chickpeas',
      'oats',
      'banana',
      'eggs',
      'tofu',
      'yogurt',
      'rice',
    ].find(
      (food) =>
        !ingredientsOf(before).some((id) =>
          getIngredient(id)?.names.en.toLowerCase().includes(food),
        ),
    );
    expect(unseen).toBeDefined();

    await put(user, { likes: [unseen] });

    const shown = ingredientsOf(await getReady(user, TODAY)).map((id) =>
      getIngredient(id)?.names.en.toLowerCase(),
    );
    expect(shown.some((name) => name?.includes(unseen!))).toBe(true);
  });

  it('never overrides a dislike: a food that is liked and disliked stays out', async () => {
    const user = await foodUser(api);
    const food = (await getReady(user, TODAY)).meals[0]?.idea?.portions[0]?.ingredientId;
    const name =
      getIngredient(food ?? '')
        ?.names.en.split(',')[0]!
        .toLowerCase() ?? '';
    expect(name).not.toBe('');
    await user.call(HttpMethod.Put, nutritionPath(NutritionSubpath.Dislikes), { dislikes: [name] });

    await put(user, { likes: [name] });

    expect(ingredientsOf(await getReady(user, TODAY))).not.toContain(food);
  });

  it('turns away a list that does not fit with 400, storing nothing and never echoing it', async () => {
    const user = await foodUser(api);
    await put(user, { likes: ['salmon'] });
    const bad = [
      { likes: Array.from({ length: 11 }, (_, i) => `food ${i}`) },
      { likes: ['x'.repeat(41)] },
      { likes: ['   '] },
      { likes: 'salmon' },
      {},
    ];
    for (const body of bad) {
      const response = await put(user, body);
      expect(response.status).toBe(400);
      expect(await response.json()).toEqual({ error: ApiErrorCode.InvalidRequest });
    }
    const [row] = await api.db.select().from(profile).where(eq(profile.userId, user.userId));
    expect(row?.likedFoods).toEqual(['salmon']);
  });

  it('answers 404 before the setup, 401 without a token and 422 while Nutrition is off', async () => {
    const locked = await programUser(api, { foodOnly: true });
    expect((await put(locked, { likes: ['salmon'] })).status).toBe(404);
    expect((await locked.call(HttpMethod.Put, PATH, { likes: [] }, false)).status).toBe(401);

    const off = await foodUser(api);
    await off.call(
      HttpMethod.Post,
      ApiPath.Screening,
      screeningSubmission([ScreeningQuestion.EatingDisorder]),
    );
    const response = await put(off, { likes: ['salmon'] });
    expect(response.status).toBe(422);
    expect(await response.json()).toEqual({ error: ApiErrorCode.NutritionOff });
  });

  it('is part of the export with the setup, and goes with the account', async () => {
    const user = await foodUser(api);
    await put(user, { likes: ['salmon'] });

    const exported = userExportSchema.parse(
      await (await user.call(HttpMethod.Get, ApiPath.MeExport)).json(),
    );
    expect(exported.nutritionSetup?.likes).toEqual(['salmon']);

    expect((await user.call(HttpMethod.Delete, ApiPath.Me)).status).toBe(204);
    expect(await api.db.select().from(profile).where(eq(profile.userId, user.userId))).toEqual([]);
  });
});
