import { ApiPath, HttpMethod, type Exercise } from '@stamina/contracts';
import { BodyArea, LaunchSport, ScreeningQuestion, StopFlag } from '@stamina/domain';
import { asc, eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { sessionExercise } from '../src/db/schema.ts';
import { withUser } from '../src/db/with-user.ts';
import { EXERCISE_DATA_DIR } from '../src/exercises/node.ts';
import { readStoredWeeks } from '../src/program/read-stored-weeks.ts';
import {
  PROGRAM_NOW,
  approveSport,
  libraryById,
  padelPersona,
  postProgram,
  programUser,
} from './support/program-fixtures.ts';
import { screeningSubmission, type FixtureUser, type TestApi } from './support/safety-fixtures.ts';
import { createScratchDatabase, type ScratchDatabase } from './support/scratch-database.ts';
import { postStopFlag, stopFlagOf } from './support/stop-flag-fixtures.ts';
import { startTestApi } from './support/test-api.ts';

const TODAY = PROGRAM_NOW.toISOString().slice(0, 10);

describe('later stored weeks after a newly excluded area', () => {
  let api: TestApi;
  let scratch: ScratchDatabase;
  let library: Map<string, Exercise>;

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

  const player = async () => {
    const user = await programUser(api, { submission: padelPersona() });
    await postProgram(user);
    return user;
  };
  /** The current Sessions of every stored week, with their exercise ids. */
  const weeksOf = (user: FixtureUser) =>
    withUser(api.db, user.userId, async (tx) => {
      const weeks = await readStoredWeeks(tx, user.userId);
      return Promise.all(
        weeks.map(async (week) => ({
          startsOn: week.startsOn,
          sessions: await Promise.all(
            week.sessions.map(async (row) => ({
              id: row.id,
              exerciseIds: (
                await tx
                  .select({ id: sessionExercise.exerciseId })
                  .from(sessionExercise)
                  .where(eq(sessionExercise.sessionId, row.id))
                  .orderBy(asc(sessionExercise.position))
              ).map(({ id }) => id),
            })),
          ),
        })),
      );
    });
  const loading = (ids: string[], area: BodyArea) =>
    ids.filter((id) => library.get(id)!.highLoadAreas.includes(area));
  /** An area that a Session of the third week loads, so the test has something to rewrite. */
  const areaOfWeekThree = (weeks: Awaited<ReturnType<typeof weeksOf>>) => {
    const ids = weeks[2]!.sessions.flatMap(({ exerciseIds }) => exerciseIds);
    return Object.values(BodyArea).find((area) => loading(ids, area).length > 0)!;
  };

  it('rewrites every later week after a new-pain flag, without adding or removing a Session', async () => {
    const user = await player();
    const before = await weeksOf(user);
    const area = areaOfWeekThree(before);

    await postStopFlag(user, stopFlagOf(StopFlag.NewPain, TODAY, { bodyArea: area }));

    const after = await weeksOf(user);
    expect(after.map((week) => week.sessions.length)).toEqual(
      before.map((week) => week.sessions.length),
    );
    for (const week of after) {
      for (const { exerciseIds } of week.sessions) expect(loading(exerciseIds, area)).toEqual([]);
    }
    expect(after[2]!.sessions.map(({ id }) => id)).not.toEqual(
      before[2]!.sessions.map(({ id }) => id),
    );
  });

  it('does the same when a new Screening excludes the area', async () => {
    const user = await player();
    const before = await weeksOf(user);
    const area = areaOfWeekThree(before);

    const response = await user.call(
      HttpMethod.Post,
      ApiPath.Screening,
      screeningSubmission([ScreeningQuestion.BoneJointMuscle], { bodyAreas: [area] }),
    );
    expect(response.status).toBe(200);

    for (const week of await weeksOf(user)) {
      for (const { exerciseIds } of week.sessions) expect(loading(exerciseIds, area)).toEqual([]);
    }
  });

  it('leaves a later Session that loads no excluded area as it was', async () => {
    const user = await player();
    const before = await weeksOf(user);
    const area = areaOfWeekThree(before);
    const untouched = before
      .flatMap((week) => week.sessions)
      .filter(({ exerciseIds }) => loading(exerciseIds, area).length === 0)
      .map(({ id }) => id);

    await postStopFlag(user, stopFlagOf(StopFlag.NewPain, TODAY, { bodyArea: area }));

    const ids = new Set((await weeksOf(user)).flatMap((week) => week.sessions.map(({ id }) => id)));
    for (const id of untouched) expect(ids.has(id)).toBe(true);
  });
});
