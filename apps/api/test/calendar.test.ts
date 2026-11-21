import { ApiPath, HttpMethod, HttpStatus, calendarSchema } from '@stamina/contracts';
import {
  CALENDAR_MAX_DAYS,
  DayType,
  Intensity,
  LaunchSport,
  SessionStatus,
  addDays,
} from '@stamina/domain';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { ApiErrorCode } from '../src/enums/api-error-code.ts';
import { EXERCISE_DATA_DIR } from '../src/exercises/node.ts';
import { activityOf, postActivity } from './support/activity-fixtures.ts';
import { checkinOf, postCheckin } from './support/checkin-fixtures.ts';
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
import { postFinish } from './support/session-fixtures.ts';
import { startTestApi } from './support/test-api.ts';

/** `PROGRAM_NOW` is Thursday 2026-11-05; the Program starts on the Friday. */
const TODAY = '2026-11-05';

describe('Calendar', () => {
  let api: TestApi;
  let scratch: ScratchDatabase;
  const lines: string[] = [];

  beforeAll(async () => {
    scratch = await createScratchDatabase(EXERCISE_DATA_DIR);
    api = await startTestApi({
      databaseUrl: scratch.url,
      now: () => PROGRAM_NOW,
      log: (line) => lines.push(line),
    });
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
  const read = (user: FixtureUser, from: string, to: string) =>
    user.call(HttpMethod.Get, `${ApiPath.Calendar}?from=${from}&to=${to}`);
  const cellsOf = async (user: FixtureUser, from: string, to: string) => {
    const response = await read(user, from, to);
    expect(response.status).toBe(HttpStatus.Ok);
    return calendarSchema.parse(await response.json()).cells;
  };

  it('shows the Sessions of the stored weeks, one cell per day', async () => {
    const user = await player();
    const week = (await getProgram(user))!;

    const cells = await cellsOf(user, PROGRAM_STARTS_ON, addDays(PROGRAM_STARTS_ON, 27));

    expect(cells.map(({ date }) => date)).toEqual(
      Array.from({ length: 28 }, (_, offset) => addDays(PROGRAM_STARTS_ON, offset)),
    );
    expect(cells.filter(({ session }) => session !== null)).toHaveLength(12);
    for (const planned of week.sessions) {
      const cell = cells.find(({ date }) => date === planned.date)!;
      expect(cell).toMatchObject({
        dayType: DayType.Session,
        session: { id: planned.id, focus: planned.focus, minutes: planned.minutes },
      });
    }
    const rest = cells.filter(({ session }) => session === null);
    expect(
      rest.every(({ dayType, activities }) => dayType === DayType.Rest && activities.length === 0),
    ).toBe(true);
  });

  it('reads a finished Session as completed', async () => {
    const user = await player();
    const first = (await getProgram(user))!.sessions[0]!;
    await postFinish(user, first.id, { id: crypto.randomUUID(), rpe: 7 });

    const [cell] = await cellsOf(user, first.date, first.date);

    expect(cell!.session).toMatchObject({ id: first.id, status: SessionStatus.Completed });
  });

  it('shows an Activity and lets a hard one decide the day type', async () => {
    const user = await player();
    const day = addDays(TODAY, 1);
    const { result } = await postActivity(user, activityOf(day, { intensity: Intensity.Hard }));
    if (!('activity' in result)) throw new Error('expected a saved Activity');

    const [cell] = await cellsOf(user, day, day);

    expect(cell!.dayType).toBe(DayType.HardActivity);
    expect(cell!.activities).toEqual([
      {
        id: result.activity.id,
        planned: result.activity.planned,
        intensity: Intensity.Hard,
        eventKind: null,
      },
    ]);
  });

  it('flags a poor Check-in on its day only', async () => {
    const user = await player();
    await postCheckin(user, checkinOf(TODAY, { sleep: 1, soreness: 1, energy: 5 }));

    const cells = await cellsOf(user, addDays(TODAY, -1), addDays(TODAY, 1));

    expect(cells.map(({ poorCheckin }) => poorCheckin)).toEqual([false, true, false]);
  });

  it('shows nothing of another person`s Program, Activities or Check-ins', async () => {
    const owner = await player();
    await postCheckin(owner, checkinOf(TODAY, { sleep: 1, soreness: 1, energy: 1 }));
    const other = await programUser(api, { submission: padelPersona() });

    const cells = await cellsOf(other, PROGRAM_STARTS_ON, addDays(PROGRAM_STARTS_ON, 6));

    expect(
      cells.every(
        ({ session, activities, poorCheckin }) =>
          session === null && activities.length === 0 && !poorCheckin,
      ),
    ).toBe(true);
  });

  describe('the range', () => {
    it('allows exactly the most days', async () => {
      const user = await player();
      const cells = await cellsOf(user, TODAY, addDays(TODAY, CALENDAR_MAX_DAYS - 1));
      expect(cells).toHaveLength(CALENDAR_MAX_DAYS);
    });

    it('refuses one day more with its own error code', async () => {
      const user = await player();
      const response = await read(user, TODAY, addDays(TODAY, CALENDAR_MAX_DAYS));
      expect(response.status).toBe(HttpStatus.BadRequest);
      expect(await response.json()).toEqual({ error: ApiErrorCode.CalendarRangeTooLarge });
    });

    it('refuses a missing, malformed or reversed range as an invalid request', async () => {
      const user = await player();
      for (const path of [
        ApiPath.Calendar,
        `${ApiPath.Calendar}?from=${TODAY}`,
        `${ApiPath.Calendar}?from=today&to=${TODAY}`,
        `${ApiPath.Calendar}?from=2026-02-30&to=2026-03-01`,
        `${ApiPath.Calendar}?from=${addDays(TODAY, 1)}&to=${TODAY}`,
      ]) {
        const response = await user.call(HttpMethod.Get, path);
        expect(response.status).toBe(HttpStatus.BadRequest);
        expect(await response.json()).toEqual({ error: ApiErrorCode.InvalidRequest });
      }
    });

    it('answers 401 without a token', async () => {
      const user = await player();
      const response = await user.call(
        HttpMethod.Get,
        `${ApiPath.Calendar}?from=${TODAY}&to=${TODAY}`,
        undefined,
        false,
      );
      expect(response.status).toBe(HttpStatus.Unauthorized);
    });
  });

  it('logs the route pattern only, never the days asked for', async () => {
    const user = await player();
    lines.length = 0;

    await read(user, '2026-11-09', '2026-11-15');

    const logged = JSON.parse(lines.at(-1)!);
    expect(logged).toMatchObject({ route: '/calendar', status: 200 });
    expect(lines.at(-1)).not.toContain('2026-11-09');
    expect(lines.at(-1)).not.toContain('from=');
  });

  it('shows rest days for a person who has no Program yet', async () => {
    const user = await programUser(api, { submission: padelPersona() });

    const cells = await cellsOf(user, TODAY, addDays(TODAY, 2));

    expect(cells.map(({ dayType }) => dayType)).toEqual([DayType.Rest, DayType.Rest, DayType.Rest]);
  });
});
