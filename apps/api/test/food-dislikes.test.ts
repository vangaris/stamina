import {
  HttpMethod,
  NutritionStatus,
  NutritionSubpath,
  foodDislikesSchema,
  nutritionPath,
} from '@stamina/contracts';
import { getIngredient, ScreeningQuestion } from '@stamina/domain';
import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { unavailableAiProvider } from '../src/ai/index.ts';
import { profile } from '../src/db/schema.ts';
import { ApiErrorCode } from '../src/enums/api-error-code.ts';
import { EXERCISE_DATA_DIR } from '../src/exercises/node.ts';
import { foodUser, getNutrition, getReady, setupOf } from './support/nutrition-fixtures.ts';
import { programUser } from './support/program-fixtures.ts';
import {
  screeningSubmission,
  type FixtureUser,
  type TestApi,
} from './support/safety-fixtures.ts';
import { createScratchDatabase, type ScratchDatabase } from './support/scratch-database.ts';
import { startTestApi } from './support/test-api.ts';
import { ApiPath } from '@stamina/contracts';

const TODAY = '2026-11-12';
const NOW = new Date(`${TODAY}T12:00:00.000Z`);
const PATH = nutritionPath(NutritionSubpath.Dislikes);

describe('Food dislikes after the Unlock Meals setup', () => {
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

  it('replaces the list, trimmed, and leaves the rest of the setup alone', async () => {
    const user = await foodUser(api, { dislikes: ['olives'], mealsPerDay: 4 });

    const response = await put(user, { dislikes: ['  anchovies ', 'okra'] });

    expect(response.status).toBe(200);
    expect(foodDislikesSchema.parse(await response.json())).toEqual({
      dislikes: ['anchovies', 'okra'],
    });
    expect(await getReady(user, TODAY)).toMatchObject({
      setup: { ...setupOf({ dislikes: ['anchovies', 'okra'], mealsPerDay: 4 }) },
    });
    expect((await put(user, { dislikes: [] })).status).toBe(200);
    expect((await getReady(user, TODAY)).setup.dislikes).toEqual([]);
  });

  it('keeps a disliked food out of the next Meals the person opens', async () => {
    const user = await foodUser(api);
    const food = (await getReady(user, TODAY)).meals[0]?.idea?.portions[0]?.ingredientId;
    const name = getIngredient(food ?? '')?.names.en ?? '';
    expect(name).not.toBe('');

    await put(user, { dislikes: [name.split(',')[0]!.toLowerCase()] });

    const after = await getReady(user, TODAY);
    const shown = after.meals.flatMap(({ idea }) => idea?.portions.map((p) => p.ingredientId));
    expect(shown).not.toContain(food);
  });

  it('turns away a list that does not fit with 400, storing nothing and never echoing it', async () => {
    const user = await foodUser(api, { dislikes: ['olives'] });
    const bad = [
      { dislikes: Array.from({ length: 11 }, (_, i) => `food ${i}`) },
      { dislikes: ['x'.repeat(41)] },
      { dislikes: ['   '] },
      { dislikes: 'olives' },
      {},
    ];
    for (const body of bad) {
      const response = await put(user, body);
      expect(response.status).toBe(400);
      expect(await response.json()).toEqual({ error: ApiErrorCode.InvalidRequest });
    }
    const [row] = await api.db.select().from(profile).where(eq(profile.userId, user.userId));
    expect(row?.dislikes).toEqual(['olives']);
  });

  it('answers 404 before the Unlock Meals setup and 401 without a token', async () => {
    const locked = await programUser(api, { foodOnly: true });
    expect((await put(locked, { dislikes: ['okra'] })).status).toBe(404);
    expect((await locked.call(HttpMethod.Put, PATH, { dislikes: [] }, false)).status).toBe(401);
  });

  it('answers 422 nutrition_off while Nutrition is off, storing nothing', async () => {
    const user = await foodUser(api, { dislikes: ['olives'] });
    await user.call(
      HttpMethod.Post,
      ApiPath.Screening,
      screeningSubmission([ScreeningQuestion.EatingDisorder]),
    );

    const response = await put(user, { dislikes: ['okra'] });

    expect(response.status).toBe(422);
    expect(await response.json()).toEqual({ error: ApiErrorCode.NutritionOff });
    expect(await getNutrition(user, TODAY)).toEqual({ status: NutritionStatus.Off });
    const [row] = await api.db.select().from(profile).where(eq(profile.userId, user.userId));
    expect(row?.dislikes).toEqual(['olives']);
  });

  it('changes nobody else’s list', async () => {
    const mine = await foodUser(api, { dislikes: ['olives'] });
    const theirs = await foodUser(api, { dislikes: ['okra'] });
    await put(mine, { dislikes: ['anchovies'] });
    expect((await getReady(theirs, TODAY)).setup.dislikes).toEqual(['okra']);
  });
});
