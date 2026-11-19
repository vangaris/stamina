import { ApiPath, HttpMethod, topUpProgramResponseSchema } from '@stamina/contracts';
import { LaunchSport, WEEKS_AHEAD, WEEKS_IN_BLOCK, addDays } from '@stamina/domain';
import { asc, eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { block, session } from '../src/db/schema.ts';
import { withUser } from '../src/db/with-user.ts';
import { readProgramWeeks } from '../src/program/index.ts';
import { EXERCISE_DATA_DIR } from '../src/exercises/node.ts';
import {
  PROGRAM_NOW,
  PROGRAM_STARTS_ON,
  approveSport,
  getProgram,
  padelPersona,
  postProgram,
  programUser,
} from './support/program-fixtures.ts';
import type { FixtureUser, TestApi } from './support/safety-fixtures.ts';
import { createScratchDatabase, type ScratchDatabase } from './support/scratch-database.ts';
import { startTestApi } from './support/test-api.ts';

const DAY_MS = 24 * 60 * 60 * 1000;
const dayAfter = (days: number) => new Date(PROGRAM_NOW.getTime() + days * DAY_MS);
const WEEK_STARTS = [0, 7, 14, 21].map((days) => addDays(PROGRAM_STARTS_ON, days));

describe('Program weeks ahead', () => {
  let api: TestApi;
  let scratch: ScratchDatabase;
  let clock = PROGRAM_NOW;

  beforeAll(async () => {
    scratch = await createScratchDatabase(EXERCISE_DATA_DIR);
    api = await startTestApi({ databaseUrl: scratch.url, now: () => clock });
    await approveSport(api, LaunchSport.Padel);
  });
  afterAll(async () => {
    await api.close();
    await scratch.drop();
  });

  const player = async () => {
    clock = PROGRAM_NOW;
    const user = await programUser(api, { submission: padelPersona() });
    await postProgram(user);
    return user;
  };
  const topUp = async (user: FixtureUser) => {
    const response = await user.call(HttpMethod.Post, `${ApiPath.Program}/top-up`);
    expect(response.status).toBe(200);
    return topUpProgramResponseSchema.parse(await response.json()).weeksMade;
  };
  const rowsOf = (user: FixtureUser) =>
    api.db
      .select()
      .from(session)
      .where(eq(session.userId, user.userId))
      .orderBy(asc(session.date), asc(session.revision));
  const blocksOf = (user: FixtureUser) =>
    api.db.select().from(block).where(eq(block.userId, user.userId)).orderBy(asc(block.position));

  it('stores the first Block, four weeks of Sessions, when the Program is made', async () => {
    const user = await player();
    const rows = await rowsOf(user);

    expect(new Set(rows.map(({ weekInBlock }) => weekInBlock))).toEqual(new Set([1, 2, 3, 4]));
    expect(rows).toHaveLength(WEEKS_AHEAD * 3);
    expect((await blocksOf(user)).map(({ position }) => position)).toEqual([1]);
    for (const [index, start] of WEEK_STARTS.entries()) {
      const week = rows.filter(({ weekInBlock }) => weekInBlock === index + 1);
      expect(week.every(({ date }) => date >= start && date <= addDays(start, 6))).toBe(true);
    }
  });

  it('stores the later weeks by rules only, each with the hash of its own inputs', async () => {
    const rows = await rowsOf(await player());
    const later = rows.filter(({ weekInBlock }) => weekInBlock > 1);

    expect(
      later.every(({ model, promptVersion }) => model === null && promptVersion === null),
    ).toBe(true);
    expect(
      later.every(({ revision, supersedesId }) => revision === 1 && supersedesId === null),
    ).toBe(true);
    const hashes = rows.map(({ weekInBlock, inputsHash }) => [weekInBlock, inputsHash] as const);
    expect(new Set(hashes.map(([, hash]) => hash)).size).toBe(WEEKS_IN_BLOCK);
  });

  it('still answers GET /program with the week that holds today', async () => {
    const user = await player();

    expect((await getProgram(user))!.block).toMatchObject({
      startsOn: PROGRAM_STARTS_ON,
      weekInBlock: 1,
    });
    clock = dayAfter(1 + 14);
    expect((await getProgram(user))!.block).toMatchObject({
      startsOn: WEEK_STARTS[2],
      weekInBlock: 3,
    });
    clock = PROGRAM_NOW;
  });

  it('stores nothing more while enough weeks are stored, however often it is asked', async () => {
    const user = await player();
    const before = await rowsOf(user);

    expect(await topUp(user)).toBe(0);
    expect(await topUp(user)).toBe(0);
    expect(await rowsOf(user)).toEqual(before);
  });

  it('tops up into a new Block as weeks pass, and never edits a stored week', async () => {
    const user = await player();
    const before = await rowsOf(user);

    clock = dayAfter(1 + 14);
    expect(await topUp(user)).toBe(WEEKS_AHEAD - 1 - 1);
    expect(await topUp(user)).toBe(0);

    const after = await rowsOf(user);
    expect(after.slice(0, 0)).toEqual([]);
    for (const row of before) expect(after).toContainEqual(row);
    const blocks = await blocksOf(user);
    expect(blocks.map(({ position }) => position)).toEqual([1, 2]);
    expect(blocks[1]!.startsOn).toBe(addDays(WEEK_STARTS[3]!, 7));
    const second = after.filter(({ blockId }) => blockId === blocks[1]!.id);
    expect(new Set(second.map(({ weekInBlock }) => weekInBlock))).toEqual(new Set([1, 2]));
    clock = PROGRAM_NOW;
  });

  it('keeps the Block`s Emphasis through its weeks', async () => {
    const user = await player();
    clock = dayAfter(1 + 14);
    await topUp(user);

    const blocks = await blocksOf(user);
    const weeks = await withUser(api.db, user.userId, (tx) =>
      readProgramWeeks(tx, user.userId, PROGRAM_STARTS_ON, '2027-12-31'),
    );
    expect(weeks.map(({ block }) => block.weekInBlock)).toEqual([1, 2, 3, 4, 1, 2]);
    expect(weeks.slice(0, 4).every(({ block }) => block.emphasis === blocks[0]!.emphasis)).toBe(
      true,
    );
    expect(weeks.slice(4).every(({ block }) => block.emphasis === blocks[1]!.emphasis)).toBe(true);
    clock = PROGRAM_NOW;
  });

  it('reads only the stored weeks that have a day in the range, oldest first', async () => {
    const user = await player();
    const weeks = await withUser(api.db, user.userId, (tx) =>
      readProgramWeeks(tx, user.userId, WEEK_STARTS[1]!, addDays(WEEK_STARTS[2]!, 2)),
    );

    expect(weeks.map(({ block }) => block.startsOn)).toEqual([WEEK_STARTS[1], WEEK_STARTS[2]]);
    expect(
      await withUser(api.db, user.userId, (tx) =>
        readProgramWeeks(tx, user.userId, '2030-01-01', '2030-01-31'),
      ),
    ).toEqual([]);
  });

  it('stores no weeks that are already over after a long lapse', async () => {
    const user = await player();
    const before = await rowsOf(user);

    clock = dayAfter(1 + 100);
    expect(await topUp(user)).toBe(0);
    expect(await rowsOf(user)).toEqual(before);
    clock = PROGRAM_NOW;
  });

  it('makes nothing before the Program exists', async () => {
    clock = PROGRAM_NOW;
    const user = await programUser(api, { submission: padelPersona() });
    expect(await topUp(user)).toBe(0);
  });
});
