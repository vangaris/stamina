import {
  ApiPath,
  HttpMethod,
  HttpStatus,
  SaveProfileStatus,
  saveProfileResultSchema,
} from '@stamina/contracts';
import { LaunchSport, ScreeningQuestion, Weekday } from '@stamina/domain';
import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { block, session } from '../src/db/schema.ts';
import { withUser } from '../src/db/with-user.ts';
import { EXERCISE_DATA_DIR } from '../src/exercises/node.ts';
import { readStoredWeeks } from '../src/program/read-stored-weeks.ts';
import { issueInvite, validSubmission } from './support/profile-fixtures.ts';
import {
  PROGRAM_NOW,
  approveSport,
  padelPersona,
  postProgram,
  programUser,
} from './support/program-fixtures.ts';
import { screeningSubmission, type FixtureUser, type TestApi } from './support/safety-fixtures.ts';
import { createScratchDatabase, type ScratchDatabase } from './support/scratch-database.ts';
import { postFinish } from './support/session-fixtures.ts';
import { startTestApi } from './support/test-api.ts';

const MON_TO_SAT = [Weekday.Mon, Weekday.Tue, Weekday.Wed, Weekday.Thu, Weekday.Fri, Weekday.Sat];

describe('stored weeks made again after a change of schedule or mode', () => {
  let api: TestApi;
  let scratch: ScratchDatabase;

  beforeAll(async () => {
    scratch = await createScratchDatabase(EXERCISE_DATA_DIR);
    api = await startTestApi({ databaseUrl: scratch.url, now: () => PROGRAM_NOW });
    await approveSport(api, LaunchSport.Padel);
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
  /** Every stored week the Program shows now, oldest first, with its Sessions' ids and days. */
  const weeksOf = (user: FixtureUser) =>
    withUser(api.db, user.userId, async (tx) =>
      (await readStoredWeeks(tx, user.userId)).map((week) => ({
        startsOn: week.startsOn,
        blockPosition: week.block.position,
        sessions: week.sessions.map(({ id, date, limited }) => ({ id, date, limited })),
      })),
    );
  const saveProfile = async (user: FixtureUser, perWeek: number) => {
    const response = await user.call(
      HttpMethod.Post,
      ApiPath.Profile,
      validSubmission({
        ...padelPersona(),
        trainingWeek: {
          sessionsPerWeek: perWeek,
          sessionMinutes: 45,
          availableDays: MON_TO_SAT,
        },
        inviteCode: await issueInvite(api.db),
      }),
    );
    expect(response.status).toBe(HttpStatus.Ok);
    expect(saveProfileResultSchema.parse(await response.json()).status).toBe(
      SaveProfileStatus.Saved,
    );
  };

  it('remakes the weeks after the current one for a changed training week, without touching this week', async () => {
    const user = await player();
    const before = await weeksOf(user);
    expect(before).toHaveLength(4);
    expect(before.every((week) => week.sessions.length === 3)).toBe(true);

    await saveProfile(user, 2);

    const after = await weeksOf(user);
    expect(after.map((week) => week.startsOn)).toEqual(before.map((week) => week.startsOn));
    expect(after[0]).toEqual(before[0]);
    expect(after.slice(1).every((week) => week.sessions.length === 2)).toBe(true);
    expect(after.slice(1).every((week) => week.blockPosition > before[0]!.blockPosition)).toBe(
      true,
    );
    // Nothing was deleted: the old Sessions are still stored, as history.
    const rows = await api.db.select().from(session).where(eq(session.userId, user.userId));
    expect(rows.length).toBe(before.flatMap((week) => week.sessions).length + 2 * 3);
  });

  it('leaves the weeks alone when the profile save changes nothing the engine plans from', async () => {
    const user = await player();
    const before = await weeksOf(user);

    await saveProfile(user, 3);

    expect(await weeksOf(user)).toEqual(before);
    expect(await api.db.select().from(block).where(eq(block.userId, user.userId))).toHaveLength(1);
  });

  it('never remakes a week with a Session already finished, or any week before it', async () => {
    const user = await player();
    const before = await weeksOf(user);
    const finishedId = before[2]!.sessions[0]!.id;
    await postFinish(user, finishedId, { id: crypto.randomUUID(), rpe: 6 });

    await saveProfile(user, 2);

    const after = await weeksOf(user);
    expect(after.slice(0, 3)).toEqual(before.slice(0, 3));
    expect(after[3]!.sessions).toHaveLength(2);
  });

  it('does nothing before there is a Program', async () => {
    const user = await programUser(api, { submission: padelPersona() });

    await saveProfile(user, 2);

    expect(await weeksOf(user)).toEqual([]);
  });

  it('makes the weeks again under Limited mode when a doctor has said the person can train', async () => {
    const user = await player();
    // A Screening that refers the person pauses new Programs; the stored weeks stay Full until
    // the person says a doctor has seen them, and then they are made again as Limited.
    const referred = await user.call(
      HttpMethod.Post,
      ApiPath.Screening,
      screeningSubmission([ScreeningQuestion.HeartCondition]),
    );
    expect(referred.status).toBe(HttpStatus.Ok);
    const before = await weeksOf(user);
    expect(before.every((week) => week.sessions.every(({ limited }) => !limited))).toBe(true);

    expect((await user.call(HttpMethod.Post, ApiPath.DoctorOk)).status).toBe(HttpStatus.Ok);

    const after = await weeksOf(user);
    expect(after[0]).toEqual(before[0]);
    expect(after.slice(1).every((week) => week.sessions.every(({ limited }) => limited))).toBe(
      true,
    );
  });
});
