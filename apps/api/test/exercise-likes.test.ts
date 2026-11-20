import {
  ApiPath,
  HttpMethod,
  HttpStatus,
  RecordStatus,
  exerciseDislikesSchema,
  exerciseLikesSchema,
  userExportSchema,
  type ProgramWeek,
} from '@stamina/contracts';
import { LaunchSport, MAX_EXERCISE_LIKES } from '@stamina/domain';
import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { exerciseLike } from '../src/db/schema.ts';
import { withUser } from '../src/db/with-user.ts';
import { ApiErrorCode } from '../src/enums/api-error-code.ts';
import { EXERCISE_DATA_DIR } from '../src/exercises/node.ts';
import {
  approveSport,
  libraryById,
  padelPersona,
  postProgram,
  programUser,
} from './support/program-fixtures.ts';
import {
  PG_INSUFFICIENT_PRIVILEGE,
  type FixtureUser,
  type TestApi,
} from './support/safety-fixtures.ts';
import { createScratchDatabase, type ScratchDatabase } from './support/scratch-database.ts';
import { startTestApi } from './support/test-api.ts';

const PROGRAM_NOW = new Date('2026-11-05T10:00:00.000Z');

describe('exercise likes', () => {
  let api: TestApi;
  let scratch: ScratchDatabase;
  let libraryIds: string[];

  beforeAll(async () => {
    scratch = await createScratchDatabase(EXERCISE_DATA_DIR);
    api = await startTestApi({ databaseUrl: scratch.url, now: () => PROGRAM_NOW });
    await approveSport(api, LaunchSport.Padel);
    libraryIds = [
      ...(await libraryById(await programUser(api, { submission: padelPersona() }))).keys(),
    ];
  });
  afterAll(async () => {
    await api.close();
    await scratch.drop();
  });

  const put = (user: FixtureUser, body: unknown) =>
    user.call(HttpMethod.Put, ApiPath.ExerciseLikes, body);
  const read = async (user: FixtureUser) =>
    exerciseLikesSchema.parse(
      await (await user.call(HttpMethod.Get, ApiPath.ExerciseLikes)).json(),
    );
  const readDislikes = async (user: FixtureUser) =>
    exerciseDislikesSchema.parse(
      await (await user.call(HttpMethod.Get, ApiPath.ExerciseDislikes)).json(),
    );
  const generate = async (user: FixtureUser): Promise<ProgramWeek> => {
    const { status, result } = await postProgram(user);
    expect(status).toBe(200);
    if (result.status !== RecordStatus.Saved) throw new Error('expected a Program');
    return result.program;
  };
  const exerciseIdsOf = (week: ProgramWeek) =>
    week.sessions.flatMap((planned) => planned.exercises.map(({ exerciseId }) => exerciseId));

  describe('the list', () => {
    it('is empty at first and replaced as a whole by every save, sorted', async () => {
      const user = await programUser(api, { submission: padelPersona() });
      expect(await read(user)).toEqual({ exerciseIds: [] });

      const [a, b, c] = libraryIds.slice(0, 3) as [string, string, string];
      const saved = await put(user, { exerciseIds: [c, a] });
      expect(saved.status).toBe(HttpStatus.Ok);
      expect(exerciseLikesSchema.parse(await saved.json())).toEqual({ exerciseIds: [a, c].sort() });

      expect((await put(user, { exerciseIds: [b, a] })).status).toBe(HttpStatus.Ok);
      expect(await read(user)).toEqual({ exerciseIds: [a, b].sort() });
      expect((await put(user, { exerciseIds: [] })).status).toBe(HttpStatus.Ok);
      expect(await read(user)).toEqual({ exerciseIds: [] });
    });

    it('refuses an unknown id, repeats, too many ids and a bad body, and stores nothing', async () => {
      const user = await programUser(api, { submission: padelPersona() });
      const known = libraryIds[0]!;
      expect((await put(user, { exerciseIds: [known] })).status).toBe(HttpStatus.Ok);

      const bodies: unknown[] = [
        { exerciseIds: [known, 'no-such-exercise'] },
        { exerciseIds: [known, known] },
        { exerciseIds: libraryIds.slice(0, MAX_EXERCISE_LIKES + 1) },
        { exerciseIds: [''] },
        {},
        undefined,
      ];
      for (const body of bodies) {
        const response = await put(user, body);
        expect(response.status).toBe(HttpStatus.BadRequest);
        expect(await response.json()).toEqual({ error: ApiErrorCode.InvalidRequest });
      }
      expect(await read(user)).toEqual({ exerciseIds: [known] });
    });

    it('answers 401 without a token', async () => {
      const user = await programUser(api, { submission: padelPersona() });
      for (const method of [HttpMethod.Get, HttpMethod.Put]) {
        const response = await user.call(method, ApiPath.ExerciseLikes, undefined, false);
        expect(response.status).toBe(HttpStatus.Unauthorized);
      }
    });

    it('is private: nobody else reads it, and the database refuses to let one person write another’s', async () => {
      const owner = await programUser(api, { submission: padelPersona() });
      const other = await programUser(api, { submission: padelPersona() });
      await put(owner, { exerciseIds: [libraryIds[0]!] });

      expect(await read(other)).toEqual({ exerciseIds: [] });
      await expect(
        withUser(api.db, other.userId, (tx) =>
          tx.insert(exerciseLike).values({ userId: owner.userId, exerciseId: libraryIds[1]! }),
        ),
      ).rejects.toMatchObject({ cause: { code: PG_INSUFFICIENT_PRIVILEGE } });
    });

    it('is part of the export, and goes with the account', async () => {
      const user = await programUser(api, { submission: padelPersona() });
      await put(user, { exerciseIds: [libraryIds[2]!, libraryIds[0]!] });

      const exported = userExportSchema.parse(
        await (await user.call(HttpMethod.Get, ApiPath.MeExport)).json(),
      );
      expect(exported.exerciseLikes).toEqual([libraryIds[0]!, libraryIds[2]!].sort());

      expect((await user.call(HttpMethod.Delete, ApiPath.Me)).status).toBe(204);
      expect(
        await api.db.select().from(exerciseLike).where(eq(exerciseLike.userId, user.userId)),
      ).toEqual([]);
    });
  });

  describe('a like and a dislike of one exercise', () => {
    it('never both stand: the latest choice wins', async () => {
      const user = await programUser(api, { submission: padelPersona() });
      const [a, b] = libraryIds as [string, string];
      const dislike = (ids: string[]) =>
        user.call(HttpMethod.Put, ApiPath.ExerciseDislikes, { exerciseIds: ids });

      await dislike([a, b]);
      await put(user, { exerciseIds: [a] });
      expect(await readDislikes(user)).toEqual({ exerciseIds: [b] });
      expect(await read(user)).toEqual({ exerciseIds: [a] });

      await dislike([a, b]);
      expect(await read(user)).toEqual({ exerciseIds: [] });
      expect(await readDislikes(user)).toEqual({ exerciseIds: [a, b].sort() });
    });
  });

  describe('the plan', () => {
    it('plans a liked exercise the same week would otherwise leave out', async () => {
      const baseline = await generate(await programUser(api, { submission: padelPersona() }));
      const planned = new Set(exerciseIdsOf(baseline));
      const unplanned = libraryIds.filter((id) => !planned.has(id)).slice(0, MAX_EXERCISE_LIKES);

      const user = await programUser(api, { submission: padelPersona() });
      expect((await put(user, { exerciseIds: unplanned })).status).toBe(HttpStatus.Ok);
      const week = await generate(user);

      expect(exerciseIdsOf(week).some((id) => unplanned.includes(id))).toBe(true);
      expect(week.sessions).toHaveLength(baseline.sessions.length);
    });

    it('does not change a Program that already exists', async () => {
      const user = await programUser(api, { submission: padelPersona() });
      const before = await generate(user);

      await put(user, { exerciseIds: libraryIds.slice(0, 5) });

      expect(await generate(user)).toEqual(before);
    });
  });
});
