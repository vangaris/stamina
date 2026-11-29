import {
  ApiPath,
  HttpMethod,
  HttpStatus,
  RecordStatus,
  trainingStyleSchema,
  userExportSchema,
  type ProgramWeek,
} from '@stamina/contracts';
import { LaunchSport, OLYMPIC_LIFT_IDS, TrainingStyle } from '@stamina/domain';
import { sql } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { ApiErrorCode } from '../src/enums/api-error-code.ts';
import { EXERCISE_DATA_DIR } from '../src/exercises/node.ts';
import {
  approveSport,
  getProgram,
  libraryById,
  padelPersona,
  postProgram,
  programUser,
} from './support/program-fixtures.ts';
import { issueInvite, validSubmission } from './support/profile-fixtures.ts';
import type { FixtureUser, TestApi } from './support/safety-fixtures.ts';
import { createScratchDatabase, type ScratchDatabase } from './support/scratch-database.ts';
import { startTestApi } from './support/test-api.ts';

const PROGRAM_NOW = new Date('2026-11-05T10:00:00.000Z');

describe('training style', () => {
  let api: TestApi;
  let scratch: ScratchDatabase;
  let library: Awaited<ReturnType<typeof libraryById>>;

  beforeAll(async () => {
    scratch = await createScratchDatabase(EXERCISE_DATA_DIR);
    api = await startTestApi({ databaseUrl: scratch.url, now: () => PROGRAM_NOW });
    await approveSport(api, LaunchSport.Padel);
    library = await libraryById(await programUser(api, { submission: padelPersona() }));
  });
  afterAll(async () => {
    await api.close();
    await scratch.drop();
  });

  const put = (user: FixtureUser, body: unknown) =>
    user.call(HttpMethod.Put, ApiPath.TrainingStyle, body);
  const read = async (user: FixtureUser) =>
    trainingStyleSchema.parse(
      await (await user.call(HttpMethod.Get, ApiPath.TrainingStyle)).json(),
    );
  const generate = async (user: FixtureUser): Promise<ProgramWeek> => {
    const { status, result } = await postProgram(user);
    expect(status).toBe(200);
    if (result.status !== RecordStatus.Saved) throw new Error('expected a Program');
    return result.program;
  };
  const mainStrength = (week: ProgramWeek) =>
    week.sessions.flatMap((s) =>
      s.exercises.filter((e) => e.slot === 'main-strength').map((e) => e.exerciseId),
    );

  it('has none at first, and is set, replaced and cleared', async () => {
    const user = await programUser(api, { submission: padelPersona() });
    expect(await read(user)).toEqual({ style: null });

    const saved = await put(user, { style: TrainingStyle.Calisthenics });
    expect(saved.status).toBe(HttpStatus.Ok);
    expect(trainingStyleSchema.parse(await saved.json())).toEqual({
      style: TrainingStyle.Calisthenics,
    });
    await put(user, { style: TrainingStyle.Hyrox });
    expect(await read(user)).toEqual({ style: TrainingStyle.Hyrox });
    await put(user, { style: null });
    expect(await read(user)).toEqual({ style: null });
  });

  it('refuses an unknown style and a bad body, and stores nothing', async () => {
    const user = await programUser(api, { submission: padelPersona() });
    await put(user, { style: TrainingStyle.CrossFit });
    for (const body of [{ style: 'yoga' }, {}, { style: 3 }, undefined]) {
      const response = await put(user, body);
      expect(response.status).toBe(HttpStatus.BadRequest);
      expect(await response.json()).toEqual({ error: ApiErrorCode.InvalidRequest });
    }
    expect(await read(user)).toEqual({ style: TrainingStyle.CrossFit });
  });

  it('answers 401 without a token', async () => {
    const user = await programUser(api, { submission: padelPersona() });
    for (const method of [HttpMethod.Get, HttpMethod.Put]) {
      expect((await user.call(method, ApiPath.TrainingStyle, undefined, false)).status).toBe(
        HttpStatus.Unauthorized,
      );
    }
  });

  it('is private and part of the export', async () => {
    const owner = await programUser(api, { submission: padelPersona() });
    const other = await programUser(api, { submission: padelPersona() });
    await put(owner, { style: TrainingStyle.Weightlifting });

    expect(await read(other)).toEqual({ style: null });
    const exported = userExportSchema.parse(
      await (await owner.call(HttpMethod.Get, ApiPath.MeExport)).json(),
    );
    expect(exported.trainingStyle).toBe(TrainingStyle.Weightlifting);
  });

  it('survives a profile save', async () => {
    const user = await programUser(api, { submission: padelPersona() });
    await put(user, { style: TrainingStyle.Hyrox });
    const resaved = await user.call(
      HttpMethod.Post,
      ApiPath.Profile,
      validSubmission({ ...padelPersona(), inviteCode: await issueInvite(api.db) }),
    );
    expect(resaved.status).toBe(HttpStatus.Ok);
    expect(await read(user)).toEqual({ style: TrainingStyle.Hyrox });
  });

  describe('the plan', () => {
    it('gives a calisthenics Program the pull-up family', async () => {
      const week = await generate(
        await (async () => {
          const user = await programUser(api, { submission: padelPersona() });
          await put(user, { style: TrainingStyle.Calisthenics });
          return user;
        })(),
      );
      const ids = mainStrength(week);
      expect(ids.some((id) => ['pullups', 'chin-up', 'band-assisted-pull-up'].includes(id))).toBe(
        true,
      );
    });

    it('keeps the Olympic lifts out until a physio has reviewed them', async () => {
      const user = await programUser(api, { submission: padelPersona() });
      await put(user, { style: TrainingStyle.Weightlifting });
      const week = await generate(user);
      const planned = week.sessions.flatMap((s) => s.exercises.map((e) => e.exerciseId));
      expect(planned.some((id) => OLYMPIC_LIFT_IDS.includes(id))).toBe(false);
      expect(OLYMPIC_LIFT_IDS.every((id) => library.has(id))).toBe(true);
    });

    it('says nothing when the style could be used, or none was chosen', async () => {
      const styled = await programUser(api, { submission: padelPersona() });
      await put(styled, { style: TrainingStyle.SimpleGym });
      expect((await generate(styled)).block.styleFallback).toBe(false);
      const plain = await programUser(api, { submission: padelPersona() });
      expect((await generate(plain)).block.styleFallback).toBe(false);
    });

    it('is the same week with no style as before any style existed', async () => {
      const a = await generate(await programUser(api, { submission: padelPersona() }));
      const b = await generate(await programUser(api, { submission: padelPersona() }));
      expect(mainStrength(a)).toEqual(mainStrength(b));
    });
  });

  // Last: it removes a style's tags from this scratch library, so its pools are thin.
  describe('when the style has too few exercises', () => {
    beforeAll(async () => {
      await api.db.execute(
        sql`update exercise set styles = array_remove(styles, ${TrainingStyle.Hyrox})`,
      );
    });

    it('flags the week, keeps the flag when read again, and exports it', async () => {
      const user = await programUser(api, { submission: padelPersona() });
      await put(user, { style: TrainingStyle.Hyrox });

      expect((await generate(user)).block.styleFallback).toBe(true);
      expect((await getProgram(user))!.block.styleFallback).toBe(true);
      const exported = userExportSchema.parse(
        await (await user.call(HttpMethod.Get, ApiPath.MeExport)).json(),
      );
      const sessions = exported.programHistory.flatMap((p) => p.blocks.flatMap((b) => b.sessions));
      expect(sessions.length).toBeGreaterThan(0);
      expect(sessions.every((s) => s.styleFallback)).toBe(true);
    });
  });
});
