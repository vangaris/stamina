import {
  ApiPath,
  HttpMethod,
  HttpStatus,
  RecordStatus,
  equipmentSchema,
  userExportSchema,
  type ProgramWeek,
} from '@stamina/contracts';
import { Equipment, LaunchSport } from '@stamina/domain';
import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { profile } from '../src/db/schema.ts';
import { ApiErrorCode } from '../src/enums/api-error-code.ts';
import { EXERCISE_DATA_DIR } from '../src/exercises/node.ts';
import {
  PROGRAM_NOW,
  approveSport,
  libraryById,
  padelPersona,
  postProgram,
  programUser,
} from './support/program-fixtures.ts';
import type { FixtureUser, TestApi } from './support/safety-fixtures.ts';
import { createScratchDatabase, type ScratchDatabase } from './support/scratch-database.ts';
import { startTestApi } from './support/test-api.ts';

describe('Equipment', () => {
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
    user.call(HttpMethod.Put, ApiPath.Equipment, body);
  const read = async (user: FixtureUser) =>
    equipmentSchema.parse(await (await user.call(HttpMethod.Get, ApiPath.Equipment)).json());
  const generate = async (user: FixtureUser): Promise<ProgramWeek> => {
    const { status, result } = await postProgram(user);
    expect(status).toBe(200);
    if (result.status !== RecordStatus.Saved) throw new Error('expected a Program');
    return result.program;
  };
  const needed = (week: ProgramWeek) =>
    week.sessions.flatMap((s) =>
      s.exercises.flatMap(({ exerciseId }) => library.get(exerciseId)!.equipment),
    );

  it('has none at first, and is replaced as a whole, sorted, and cleared with an empty list', async () => {
    const user = await programUser(api, { submission: padelPersona() });
    expect(await read(user)).toEqual({ equipment: [] });

    const saved = await put(user, { equipment: [Equipment.Dumbbell, Equipment.Barbell] });
    expect(saved.status).toBe(HttpStatus.Ok);
    expect(equipmentSchema.parse(await saved.json())).toEqual({
      equipment: [Equipment.Barbell, Equipment.Dumbbell],
    });
    await put(user, { equipment: [Equipment.Bench] });
    expect(await read(user)).toEqual({ equipment: [Equipment.Bench] });
    await put(user, { equipment: [] });
    expect(await read(user)).toEqual({ equipment: [] });
  });

  it('refuses an unknown item, repeats and a bad body, and stores nothing', async () => {
    const user = await programUser(api, { submission: padelPersona() });
    await put(user, { equipment: [Equipment.Kettlebell] });

    for (const body of [
      { equipment: ['trampoline'] },
      { equipment: [Equipment.Box, Equipment.Box] },
      { equipment: 'box' },
      {},
      undefined,
    ]) {
      const response = await put(user, body);
      expect(response.status).toBe(HttpStatus.BadRequest);
      expect(await response.json()).toEqual({ error: ApiErrorCode.InvalidRequest });
    }
    expect(await read(user)).toEqual({ equipment: [Equipment.Kettlebell] });
  });

  it('answers 401 without a token, is private, and is in the export', async () => {
    const owner = await programUser(api, { submission: padelPersona() });
    const other = await programUser(api, { submission: padelPersona() });
    await put(owner, { equipment: [Equipment.PullUpBar] });

    for (const method of [HttpMethod.Get, HttpMethod.Put]) {
      expect((await owner.call(method, ApiPath.Equipment, undefined, false)).status).toBe(
        HttpStatus.Unauthorized,
      );
    }
    expect(await read(other)).toEqual({ equipment: [] });
    const exported = userExportSchema.parse(
      await (await owner.call(HttpMethod.Get, ApiPath.MeExport)).json(),
    );
    expect(exported.equipment).toEqual([Equipment.PullUpBar]);
  });

  it('plans only with what the person has, and never blocks a Program when the list is too thin', async () => {
    const rich = await programUser(api, { submission: padelPersona() });
    const have = [Equipment.Dumbbell, Equipment.Bench, Equipment.Barbell];
    await put(rich, { equipment: have });
    for (const item of needed(await generate(rich))) expect(have).toContain(item);

    const thin = await programUser(api, { submission: padelPersona() });
    await put(thin, { equipment: [Equipment.FoamRoller] });
    const week = await generate(thin);
    expect(week.sessions.every((planned) => planned.exercises.length > 0)).toBe(true);
    for (const item of needed(week))
      expect([Equipment.Dumbbell, Equipment.FoamRoller]).toContain(item);
  });

  it('does not change a Program that already exists', async () => {
    const user = await programUser(api, { submission: padelPersona() });
    const before = await generate(user);

    await put(user, { equipment: [Equipment.Dumbbell, Equipment.Barbell, Equipment.Bench] });

    expect(await generate(user)).toEqual(before);
  });

  it('answers 404 without a profile and survives a profile save', async () => {
    const none = await programUser(api, { skip: 'profile' });
    expect((await put(none, { equipment: [Equipment.Box] })).status).toBe(HttpStatus.NotFound);

    const user = await programUser(api, { submission: padelPersona() });
    await put(user, { equipment: [Equipment.Box] });
    const [row] = await api.db.select().from(profile).where(eq(profile.userId, user.userId));
    expect(row?.equipment).toEqual([Equipment.Box]);
  });
});
