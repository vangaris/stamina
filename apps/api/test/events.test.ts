import {
  ActivityRejection,
  ActivitySubpath,
  ApiPath,
  HttpMethod,
  HttpStatus,
  RecordStatus,
  SportKind,
  activityPath,
  addEventResultSchema,
  adaptationPath,
  calendarSchema,
  cancelEventPath,
  userExportSchema,
  type AddEvent,
} from '@stamina/contracts';
import {
  ActivityCancelReason,
  ActivitySource,
  AdaptationRule,
  EventKind,
  Intensity,
  LaunchSport,
  MAX_PLANNED_EVENT_DAYS,
  addDays,
} from '@stamina/domain';
import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { activity, activityCancel } from '../src/db/schema.ts';
import { ApiErrorCode } from '../src/enums/api-error-code.ts';
import { EXERCISE_DATA_DIR } from '../src/exercises/node.ts';
import { activityOf, getWeek, postActivity } from './support/activity-fixtures.ts';
import { getAdaptations, postAccept } from './support/adaptation-fixtures.ts';
import {
  PROGRAM_NOW,
  approveSport,
  padelPersona,
  postProgram,
  programUser,
} from './support/program-fixtures.ts';
import type { FixtureUser, TestApi } from './support/safety-fixtures.ts';
import { createScratchDatabase, type ScratchDatabase } from './support/scratch-database.ts';
import { startTestApi } from './support/test-api.ts';

const TODAY = PROGRAM_NOW.toISOString().slice(0, 10);
/** Saturday: the day of the Program's heavy lower Session. */
const SAT = '2026-11-07';

describe('Events', () => {
  let api: TestApi;
  let scratch: ScratchDatabase;
  let clock = PROGRAM_NOW;

  beforeAll(async () => {
    scratch = await createScratchDatabase(EXERCISE_DATA_DIR);
    api = await startTestApi({ databaseUrl: scratch.url, now: () => clock });
    await approveSport(api, LaunchSport.Padel, (profile) => ({
      ...profile,
      recoveryWindowHours: { lower: 48, upper: 24 },
    }));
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
  const eventOf = (date: string, overrides: Partial<AddEvent> = {}): AddEvent => ({
    id: crypto.randomUUID(),
    kind: EventKind.Padel,
    sport: { kind: SportKind.Launch, sport: LaunchSport.Padel },
    date,
    minutes: 90,
    ...overrides,
  });
  const postEvent = async (user: FixtureUser, body: unknown, authenticated = true) => {
    const response = await user.call(
      HttpMethod.Post,
      activityPath(ActivitySubpath.Events),
      body,
      authenticated,
    );
    return { status: response.status, json: await response.json() };
  };
  const saved = async (user: FixtureUser, event: AddEvent) => {
    const { status, json } = await postEvent(user, event);
    expect(status).toBe(HttpStatus.Ok);
    const result = addEventResultSchema.parse(json);
    if (result.status !== RecordStatus.Saved) throw new Error('expected Saved');
    return result;
  };
  const cancel = (user: FixtureUser, id: string) => user.call(HttpMethod.Post, cancelEventPath(id));
  const dayCell = async (user: FixtureUser, date: string) => {
    const response = await user.call(HttpMethod.Get, `${ApiPath.Calendar}?from=${date}&to=${date}`);
    return calendarSchema.parse(await response.json()).cells[0]!;
  };

  describe('adding', () => {
    it('plans a hard Event more than a day ahead, as an Activity that is not played yet', async () => {
      const user = await player();
      const date = addDays(TODAY, 20);

      const result = await saved(user, eventOf(date, { kind: EventKind.Tournament }));

      expect(result.recorded).toBe(true);
      expect(result.activity).toMatchObject({
        date,
        intensity: Intensity.Hard,
        planned: false,
        source: ActivitySource.Event,
        eventKind: EventKind.Tournament,
      });
      expect((await dayCell(user, date)).activities).toEqual([
        expect.objectContaining({ id: result.activity.id, eventKind: EventKind.Tournament }),
      ]);
    });

    it('carries no Load until it is played', async () => {
      const user = await player();
      const before = await getWeek(user);

      await saved(user, eventOf(addDays(TODAY, 2)));

      expect(await getWeek(user)).toEqual(before);
    });

    it('is replay-safe, and refuses a day out of range, a bad body, no token and another person’s id', async () => {
      const user = await player();
      const event = eventOf(addDays(TODAY, 5));
      await saved(user, event);

      const replay = await saved(user, event);
      expect(replay.recorded).toBe(false);

      for (const date of [addDays(TODAY, MAX_PLANNED_EVENT_DAYS + 1), addDays(TODAY, -2)]) {
        const { status, json } = await postEvent(user, eventOf(date));
        expect(status).toBe(HttpStatus.UnprocessableEntity);
        expect(json).toEqual({
          status: RecordStatus.Rejected,
          reason: ActivityRejection.DateOutOfRange,
        });
      }
      expect((await postEvent(user, eventOf(addDays(TODAY, MAX_PLANNED_EVENT_DAYS)))).status).toBe(
        HttpStatus.Ok,
      );
      for (const body of [{}, { ...event, kind: 'party' }, { ...event, minutes: 0 }, undefined]) {
        const { status, json } = await postEvent(user, body);
        expect(status).toBe(HttpStatus.BadRequest);
        expect(json).toEqual({ error: ApiErrorCode.InvalidRequest });
      }
      expect((await postEvent(user, event, false)).status).toBe(HttpStatus.Unauthorized);

      const other = await player();
      const taken = await postEvent(other, event);
      expect(taken.status).toBe(HttpStatus.Conflict);
    });
  });

  describe('the Change flow', () => {
    it('raises a suggestion for an Event the day of a heavy Session, and names it for the flow', async () => {
      const user = await player();

      const result = await saved(user, eventOf(SAT));

      expect(result.suggestionId).not.toBeNull();
      const pending = await getAdaptations(user);
      expect(pending.map(({ id }) => id)).toContain(result.suggestionId);
      expect(pending.find(({ id }) => id === result.suggestionId)!.ruleId).toBe(
        AdaptationRule.UnplannedActivity,
      );
    });

    it('raises nothing for an Event far from any heavy Session', async () => {
      const user = await player();

      const result = await saved(user, eventOf(addDays(TODAY, 200)));

      expect(result.suggestionId).toBeNull();
    });
  });

  describe('cancelling', () => {
    it('adds a cancel row, takes the Event off the calendar and drops its suggestion', async () => {
      const user = await player();
      const result = await saved(user, eventOf(SAT));
      const suggestion = (await getAdaptations(user)).find(({ id }) => id === result.suggestionId)!;

      const response = await cancel(user, result.activity.id);

      expect(response.status).toBe(HttpStatus.Ok);
      expect(await response.json()).toEqual({ recorded: true });
      expect(
        await api.db
          .select()
          .from(activityCancel)
          .where(eq(activityCancel.activityId, result.activity.id)),
      ).toEqual([expect.objectContaining({ reason: ActivityCancelReason.Cancelled })]);
      expect((await dayCell(user, SAT)).activities).toEqual([]);
      expect((await getAdaptations(user)).map(({ id }) => id)).not.toContain(suggestion.id);
      const accepted = await postAccept(user, suggestion);
      expect(accepted.status).toBe(HttpStatus.UnprocessableEntity);
    });

    it('is a replay the second time, and never cancels a played Activity or another person’s Event', async () => {
      const user = await player();
      const event = await saved(user, eventOf(addDays(TODAY, 3)));
      await cancel(user, event.activity.id);

      expect(await (await cancel(user, event.activity.id)).json()).toEqual({ recorded: false });

      const played = await postActivity(user, activityOf(TODAY));
      if (played.result.status !== RecordStatus.Saved) throw new Error('expected Saved');
      expect((await cancel(user, played.result.activity.id)).status).toBe(HttpStatus.NotFound);

      const other = await player();
      const theirs = await saved(other, eventOf(addDays(TODAY, 4)));
      expect((await cancel(user, theirs.activity.id)).status).toBe(HttpStatus.NotFound);
      expect((await cancel(user, 'not-a-uuid')).status).toBe(HttpStatus.NotFound);
    });
  });

  describe('playing', () => {
    it('takes the Event off the calendar when the day is logged, so it counts once', async () => {
      const user = await player();
      const event = await saved(user, eventOf(TODAY));

      const played = await postActivity(
        user,
        activityOf(TODAY, { intensity: Intensity.Hard, minutes: 90 }),
      );
      expect(played.status).toBe(HttpStatus.Ok);

      expect(
        await api.db
          .select()
          .from(activityCancel)
          .where(eq(activityCancel.activityId, event.activity.id)),
      ).toEqual([expect.objectContaining({ reason: ActivityCancelReason.Played })]);
      const cell = await dayCell(user, TODAY);
      expect(cell.activities.map(({ eventKind }) => eventKind)).toEqual([null]);
      expect((await getWeek(user)).load).toBeGreaterThan(0);
    });
  });

  describe('data rights', () => {
    it('is in the export with its cancel rows, and goes with the account', async () => {
      const user = await player();
      const event = await saved(user, eventOf(addDays(TODAY, 6)));
      await cancel(user, event.activity.id);

      const exported = userExportSchema.parse(
        await (await user.call(HttpMethod.Get, ApiPath.MeExport)).json(),
      );
      expect(exported.activities.map(({ id }) => id)).toContain(event.activity.id);
      expect(exported.activityCancels).toEqual([
        expect.objectContaining({
          activityId: event.activity.id,
          reason: ActivityCancelReason.Cancelled,
        }),
      ]);

      expect((await user.call(HttpMethod.Delete, ApiPath.Me)).status).toBe(204);
      expect(await api.db.select().from(activity).where(eq(activity.userId, user.userId))).toEqual(
        [],
      );
      expect(
        await api.db.select().from(activityCancel).where(eq(activityCancel.userId, user.userId)),
      ).toEqual([]);
    });
  });
});
