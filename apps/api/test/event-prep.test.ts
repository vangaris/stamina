import {
  ActivitySubpath,
  ApiPath,
  EventPrepRefusal,
  HttpMethod,
  HttpStatus,
  RecordStatus,
  SportKind,
  acceptEventPrepResultSchema,
  activityPath,
  addEventResultSchema,
  cancelEventPath,
  changeSetPath,
  ChangeSetSubpath,
  eventPrepDraftSchema,
  eventPrepPath,
  type AddEvent,
  type ProgramWeek,
} from '@stamina/contracts';
import {
  ActivityCancelReason,
  AdaptationRule,
  ChangeScope,
  EVENT_PREP_LOAD_CAP,
  EventKind,
  EventPrepKind,
  LaunchSport,
  ScreeningQuestion,
  StopFlag,
} from '@stamina/domain';
import { and, eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { changeSet, changeSetItem } from '../src/db/schema.ts';
import { EXERCISE_DATA_DIR } from '../src/exercises/node.ts';
import {
  PROGRAM_NOW,
  approveSport,
  getProgram,
  padelPersona,
  postProgram,
  programUser,
  type ProgramUserOptions,
} from './support/program-fixtures.ts';
import type { FixtureUser, TestApi } from './support/safety-fixtures.ts';
import { createScratchDatabase, type ScratchDatabase } from './support/scratch-database.ts';
import { postStopFlag, stopFlagOf } from './support/stop-flag-fixtures.ts';
import { startTestApi } from './support/test-api.ts';

const TODAY = PROGRAM_NOW.toISOString().slice(0, 10);
/** A Thursday three weeks on: inside the four stored weeks, so the taper and the build both have Sessions. */
const EVENT_DAY = '2026-11-26';

describe('preparing for a tournament', () => {
  let api: TestApi;
  let scratch: ScratchDatabase;

  beforeAll(async () => {
    scratch = await createScratchDatabase(EXERCISE_DATA_DIR);
    api = await startTestApi({
      databaseUrl: scratch.url,
      now: () => PROGRAM_NOW,
      // The behaviour behind the flag; the flag's own default is tested below.
      eventPrepReviewed: true,
    });
    await approveSport(api, LaunchSport.Padel);
  });
  afterAll(async () => {
    await api.close();
    await scratch.drop();
  });

  const player = async (options: ProgramUserOptions = {}) => {
    const user = await programUser(api, { submission: padelPersona(), ...options });
    await postProgram(user);
    return user;
  };
  const eventBody = (kind: EventKind, date = EVENT_DAY): AddEvent => ({
    id: crypto.randomUUID(),
    kind,
    sport: { kind: SportKind.Launch, sport: LaunchSport.Padel },
    date,
    minutes: 120,
  });
  const planEvent = async (user: FixtureUser, kind = EventKind.Tournament, date = EVENT_DAY) => {
    const body = eventBody(kind, date);
    const response = await user.call(HttpMethod.Post, activityPath(ActivitySubpath.Events), body);
    expect(response.status).toBe(HttpStatus.Ok);
    expect(addEventResultSchema.parse(await response.json()).status).toBe(RecordStatus.Saved);
    return body.id;
  };
  const draft = async (user: FixtureUser, id: string) => {
    const response = await user.call(HttpMethod.Get, eventPrepPath(id));
    return { status: response.status, json: await response.json() };
  };
  const accept = async (user: FixtureUser, id: string) => {
    const response = await user.call(HttpMethod.Post, eventPrepPath(id));
    return { status: response.status, json: await response.json() };
  };
  /** Every Session of the stored weeks as `date -> total sets`, from the calendar-free program read. */
  const setsByDate = async (user: FixtureUser) => {
    const rows = await api.db.execute<{ date: string; sets: number }>(
      `select s.date::text as date, sum(e.sets)::int as sets
         from session s join session_exercise e on e.session_id = s.id
        where s.user_id = '${user.userId}'
          and not exists (select 1 from session n where n.supersedes_id = s.id)
        group by s.date order by s.date` as never,
    );
    return Object.fromEntries(
      (rows as unknown as { rows: { date: string; sets: number }[] }).rows.map((row) => [
        row.date,
        row.sets,
      ]),
    );
  };

  it('drafts the reshape toward a tournament as a diff: easier days before it, a little more earlier, within the cap', async () => {
    const user = await player();
    const id = await planEvent(user);

    const { status, json } = await draft(user, id);

    expect(status).toBe(HttpStatus.Ok);
    const result = eventPrepDraftSchema.parse(json);
    expect(result.refusal).toBeNull();
    expect(result.changes.length).toBeGreaterThan(0);
    for (const change of result.changes) {
      expect(change.date < EVENT_DAY).toBe(true);
      if (change.kind === EventPrepKind.Taper)
        expect(change.setsAfter).toBeLessThan(change.setsBefore);
      else expect(change.setsAfter).toBeGreaterThan(change.setsBefore);
    }
    // Added sets never pass the cap of the week's planned sets.
    const before = await setsByDate(user);
    const added = result.changes
      .filter(({ kind }) => kind === EventPrepKind.Build)
      .reduce((sum, { setsAfter, setsBefore }) => sum + setsAfter - setsBefore, 0);
    const planned = Object.values(before).reduce((sum, sets) => sum + sets, 0);
    expect(added).toBeLessThanOrEqual(Math.floor(planned * EVENT_PREP_LOAD_CAP));
    // A draft stores nothing.
    expect(await setsByDate(user)).toEqual(before);
  });

  it('accepts into one Change set across the weeks, and one Undo restores them', async () => {
    const user = await player();
    const id = await planEvent(user);
    const before = await setsByDate(user);
    const programBefore = (await getProgram(user)) as ProgramWeek;

    const { status, json } = await accept(user, id);

    expect(status).toBe(HttpStatus.Ok);
    const saved = acceptEventPrepResultSchema.parse(json);
    if (saved.status !== RecordStatus.Saved) throw new Error('expected Saved');
    const after = await setsByDate(user);
    expect(after).not.toEqual(before);
    for (const change of saved.changes) expect(after[change.date]).toBe(change.setsAfter);

    const sets = await api.db
      .select()
      .from(changeSet)
      .where(
        and(eq(changeSet.userId, user.userId), eq(changeSet.trigger, AdaptationRule.EventPrep)),
      );
    expect(sets).toHaveLength(1);
    expect(sets[0]!.scope).toBe(ChangeScope.Program);
    const items = await api.db
      .select()
      .from(changeSetItem)
      .where(eq(changeSetItem.changeSetId, saved.changeSetId));
    expect(items).toHaveLength(saved.changes.length);

    const undone = await user.call(
      HttpMethod.Post,
      changeSetPath(saved.changeSetId, ChangeSetSubpath.Undo),
    );
    expect(undone.status).toBe(HttpStatus.Ok);
    expect(await setsByDate(user)).toEqual(before);
    expect(((await getProgram(user)) as ProgramWeek).sessions.map(({ date }) => date)).toEqual(
      programBefore.sessions.map(({ date }) => date),
    );
  });

  it('is not made twice, until it is undone', async () => {
    const user = await player();
    const id = await planEvent(user);
    const first = acceptEventPrepResultSchema.parse((await accept(user, id)).json);
    if (first.status !== RecordStatus.Saved) throw new Error('expected Saved');

    const again = await accept(user, id);
    expect(again.status).toBe(HttpStatus.UnprocessableEntity);
    expect(again.json).toEqual({
      status: RecordStatus.Rejected,
      reason: EventPrepRefusal.AlreadyPrepared,
    });
    expect(eventPrepDraftSchema.parse((await draft(user, id)).json).refusal).toBe(
      EventPrepRefusal.AlreadyPrepared,
    );

    await user.call(HttpMethod.Post, changeSetPath(first.changeSetId, ChangeSetSubpath.Undo));
    expect((await accept(user, id)).status).toBe(HttpStatus.Ok);
  });

  it('is for a planned tournament only, and only the person’s own', async () => {
    const user = await player();
    const padel = await planEvent(user, EventKind.Padel, '2026-11-20');
    const tournament = await planEvent(user);
    const other = await player();

    for (const [who, id] of [
      [user, padel],
      [user, crypto.randomUUID()],
      [other, tournament],
    ] as const) {
      expect((await draft(who, id)).status).toBe(HttpStatus.NotFound);
      expect((await accept(who, id)).status).toBe(HttpStatus.NotFound);
    }
    expect((await user.call(HttpMethod.Get, `${ApiPath.Activities}/nope/prep`)).status).toBe(
      HttpStatus.NotFound,
    );

    await user.call(HttpMethod.Post, cancelEventPath(tournament));
    expect((await draft(user, tournament)).status).toBe(HttpStatus.NotFound);
    expect(ActivityCancelReason.Cancelled).toBe('cancelled');
  });

  describe('the vetoes', () => {
    const expectRefused = async (user: FixtureUser, id: string, reason: EventPrepRefusal) => {
      expect(eventPrepDraftSchema.parse((await draft(user, id)).json)).toEqual({
        refusal: reason,
        changes: [],
      });
      const before = await setsByDate(user);
      const result = await accept(user, id);
      expect(result.status).toBe(HttpStatus.UnprocessableEntity);
      expect(result.json).toEqual({ status: RecordStatus.Rejected, reason });
      expect(await setsByDate(user)).toEqual(before);
    };

    it('refuses in Limited mode', async () => {
      const user = await player({
        yes: [ScreeningQuestion.HeartCondition],
        doctorOk: true,
      });
      await expectRefused(user, await planEvent(user), EventPrepRefusal.Limited);
    });

    it('refuses when Screening turned Nutrition off', async () => {
      const user = await player({ yes: [ScreeningQuestion.EatingDisorder] });
      await expectRefused(user, await planEvent(user), EventPrepRefusal.NutritionOff);
    });

    it('refuses while a stop flag pauses training', async () => {
      const user = await player();
      const id = await planEvent(user);
      await postStopFlag(user, stopFlagOf(StopFlag.Fainting, TODAY));

      await expectRefused(user, id, EventPrepRefusal.Paused);
    });

    it('refuses an event that is today', async () => {
      const user = await player();
      await expectRefused(
        user,
        await planEvent(user, EventKind.Tournament, TODAY),
        EventPrepRefusal.TooLate,
      );
    });
  });

  it('says there is nothing to change for a tournament far from any stored Session', async () => {
    const user = await player();
    const id = await planEvent(user, EventKind.Tournament, '2027-06-01');

    expect(eventPrepDraftSchema.parse((await draft(user, id)).json)).toEqual({
      refusal: EventPrepRefusal.NothingToChange,
      changes: [],
    });
    expect((await accept(user, id)).status).toBe(HttpStatus.UnprocessableEntity);
  });

  describe('until a physio has reviewed it', () => {
    let held: TestApi;
    beforeAll(async () => {
      held = await startTestApi({ databaseUrl: scratch.url, now: () => PROGRAM_NOW });
    });
    afterAll(() => held.close());

    it('drafts and applies nothing, and still takes the Event', async () => {
      const user = await programUser(held, { submission: padelPersona() });
      await postProgram(user);
      const id = await planEvent(user);
      const planned = await getProgram(user);

      expect((await user.call(HttpMethod.Get, eventPrepPath(id))).status).toBe(HttpStatus.NotFound);
      // A late accept, such as one from an app that was open before the flag.
      expect((await user.call(HttpMethod.Post, eventPrepPath(id))).status).toBe(
        HttpStatus.NotFound,
      );

      expect(await getProgram(user)).toEqual(planned);
      expect(planned).not.toBeNull();
      expect(
        await held.db
          .select()
          .from(changeSet)
          .where(
            and(eq(changeSet.userId, user.userId), eq(changeSet.trigger, AdaptationRule.EventPrep)),
          ),
      ).toEqual([]);
    });

    it('still asks for a token', async () => {
      const user = await programUser(held, { submission: padelPersona() });
      const response = await user.call(
        HttpMethod.Post,
        eventPrepPath(crypto.randomUUID()),
        undefined,
        false,
      );
      expect(response.status).toBe(HttpStatus.Unauthorized);
    });
  });

  it('answers 401 without a token', async () => {
    const user = await player();
    const id = await planEvent(user);

    for (const method of [HttpMethod.Get, HttpMethod.Post]) {
      expect((await user.call(method, eventPrepPath(id), undefined, false)).status).toBe(
        HttpStatus.Unauthorized,
      );
    }
  });
});
