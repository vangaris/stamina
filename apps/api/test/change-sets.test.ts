import {
  AdaptationRejection,
  ApiPath,
  ChangeSetRejection,
  ChangeSetSubpath,
  CorrectCheckinRejection,
  HttpMethod,
  HttpStatus,
  RecordStatus,
  changeSetListSchema,
  changeSetPath,
  undoChangeSetResultSchema,
  userExportSchema,
} from '@stamina/contracts';
import {
  AdaptationChangeKind,
  AdaptationRule,
  ChangeScope,
  LaunchSport,
  SessionFocus,
  UNDO_WINDOW_HOURS,
} from '@stamina/domain';
import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { changeSet, checkin, session, sessionExercise } from '../src/db/schema.ts';
import { EXERCISE_DATA_DIR } from '../src/exercises/node.ts';
import {
  adaptationOf,
  blockRowsOf,
  exerciseRowsOf,
  pendingRules,
  postAccept,
  postPoorCheckin,
  sessionRowsOf,
} from './support/adaptation-fixtures.ts';
import { checkinOf, getLatestCheckin, postCorrection } from './support/checkin-fixtures.ts';
import {
  PROGRAM_NOW,
  PROGRAM_STARTS_ON,
  approveSport,
  getProgram,
  padelPersona,
  programUser,
} from './support/program-fixtures.ts';
import { newUser, type FixtureUser, type TestApi } from './support/safety-fixtures.ts';
import { createScratchDatabase, type ScratchDatabase } from './support/scratch-database.ts';
import { logSets, mainExerciseOf, readSessionOf, sessionsOf } from './support/session-fixtures.ts';
import { startTestApi } from './support/test-api.ts';

const SAT = '2026-11-07';
const TUE = '2026-11-10';
const MS_PER_HOUR = 60 * 60 * 1000;
const noon = (day: string, hour = 12) =>
  new Date(`${day}T${String(hour).padStart(2, '0')}:00:00.000Z`);

describe('Change sets, undo and Check-in correction', () => {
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

  /** A padel player with a Program made on `PROGRAM_NOW`; the clock then moves to `day` at noon. */
  const player = async (day = SAT) => {
    clock = PROGRAM_NOW;
    const user = await programUser(api, { submission: padelPersona() });
    const { week } = await sessionsOf(user);
    clock = noon(day);
    return { user, week };
  };

  /** The lower Session of the current week as `GET /program` shows it. */
  const lowerOf = async (user: FixtureUser) =>
    (await getProgram(user))!.sessions.find(({ focus }) => focus === SessionFocus.Lower)!;

  /** A poor Check-in on Saturday, then the lighten suggestion accepted: the Change set it made. */
  const acceptedLighten = async () => {
    const fixture = await player();
    await postPoorCheckin(fixture.user, SAT);
    const accepted = await postAccept(
      fixture.user,
      await adaptationOf(fixture.user, AdaptationRule.PoorCheckin),
    );
    if (accepted.result.status !== RecordStatus.Saved || accepted.result.changeSetId === null) {
      throw new Error('the accept made no Change set');
    }
    return { ...fixture, changeSetId: accepted.result.changeSetId, accepted };
  };

  const undo = async (user: FixtureUser, id: string) => {
    const response = await user.call(HttpMethod.Post, changeSetPath(id, ChangeSetSubpath.Undo));
    return { status: response.status, response };
  };
  const undoResult = async (user: FixtureUser, id: string) => {
    const { status, response } = await undo(user, id);
    return { status, result: undoChangeSetResultSchema.parse(await response.json()) };
  };
  const listOf = async (user: FixtureUser) => {
    const response = await user.call(HttpMethod.Get, changeSetPath());
    expect(response.status).toBe(HttpStatus.Ok);
    return changeSetListSchema.parse(await response.json()).changeSets;
  };

  describe('accepting an Adaptation', () => {
    it('writes one Change set with what raised it, how far it reached, and the Sessions it made', async () => {
      const { user, changeSetId } = await acceptedLighten();

      const [listed, ...others] = await listOf(user);

      expect(others).toEqual([]);
      expect(listed).toMatchObject({
        id: changeSetId,
        trigger: AdaptationRule.PoorCheckin,
        scope: ChangeScope.Day,
        undone: false,
      });
      expect(Date.parse(listed!.undoableUntil) - Date.parse(listed!.createdAt)).toBe(
        UNDO_WINDOW_HOURS * MS_PER_HOUR,
      );
      const [stored] = await api.db.select().from(changeSet).where(eq(changeSet.id, changeSetId));
      expect(stored).toMatchObject({ ruleIds: [AdaptationRule.PoorCheckin] });
      expect(stored!.inputsHash).toMatch(/^[0-9a-f]{64}$/);
    });

    it('makes no second Change set when the same accept is sent again', async () => {
      const { user, accepted } = await acceptedLighten();

      if (accepted.result.status !== RecordStatus.Saved) throw new Error('not accepted');
      const again = await postAccept(user, accepted.result.adaptation);

      expect(again.result).toMatchObject({
        status: RecordStatus.Saved,
        recorded: false,
        changeSetId: null,
      });
      expect(await listOf(user)).toHaveLength(1);
    });

    it('makes none when the accept is refused as stale', async () => {
      const { user } = await player();
      await postPoorCheckin(user, SAT);
      const suggestion = await adaptationOf(user, AdaptationRule.PoorCheckin);

      const refused = await postAccept(user, suggestion, [
        { sessionId: crypto.randomUUID(), revision: 1 },
      ]);

      expect(refused.result).toMatchObject({
        status: RecordStatus.Rejected,
        reason: AdaptationRejection.Stale,
      });
      expect(await listOf(user)).toEqual([]);
    });
  });

  describe('undoing', () => {
    it('replaces the changed Session with a copy of the one it replaced, as a new revision', async () => {
      const { user } = await player();
      const before = await lowerOf(user);
      await postPoorCheckin(user, SAT);
      const accepted = await postAccept(user, await adaptationOf(user, AdaptationRule.PoorCheckin));
      if (accepted.result.status !== RecordStatus.Saved) throw new Error('not accepted');
      const lightened = await lowerOf(user);
      expect(lightened.exercises).not.toEqual(before.exercises);

      const { status, result } = await undoResult(user, accepted.result.changeSetId!);

      expect(status).toBe(HttpStatus.Ok);
      expect(result).toMatchObject({ status: RecordStatus.Saved, recorded: true });
      const restored = await lowerOf(user);
      expect(restored.exercises).toEqual(before.exercises);
      expect(restored).toMatchObject({
        date: before.date,
        focus: before.focus,
        minutes: before.minutes,
      });
      expect(restored.revision).toBe(before.revision + 2);
      expect(restored.id).not.toBe(before.id);
      expect(restored.id).not.toBe(lightened.id);
    });

    it('deletes and edits nothing: every earlier revision is still stored', async () => {
      const { user, changeSetId } = await acceptedLighten();
      const rowsBefore = await sessionRowsOf(api, user.userId);

      await undo(user, changeSetId);

      const rowsAfter = await sessionRowsOf(api, user.userId);
      expect(rowsAfter).toHaveLength(rowsBefore.length + 1);
      for (const row of rowsBefore) expect(rowsAfter).toContainEqual(row);
    });

    it('marks the Change set undone and ignores a second Undo', async () => {
      const { user, changeSetId } = await acceptedLighten();
      await undo(user, changeSetId);
      const rows = await sessionRowsOf(api, user.userId);

      const again = await undoResult(user, changeSetId);

      expect(again.status).toBe(HttpStatus.Ok);
      expect(again.result).toMatchObject({ status: RecordStatus.Saved, recorded: false });
      expect(await sessionRowsOf(api, user.userId)).toEqual(rows);
      expect((await listOf(user))[0]).toMatchObject({ id: changeSetId, undone: true });
    });

    it('also undoes a repeated week: the earlier Block`s Sessions come back, the new Block holds none', async () => {
      const { user, week } = await player(TUE);
      const suggestion = await adaptationOf(user, AdaptationRule.RepeatWeek);
      expect(suggestion.change.kind).toBe(AdaptationChangeKind.RepeatWeek);
      const accepted = await postAccept(user, suggestion);
      if (accepted.result.status !== RecordStatus.Saved) throw new Error('not accepted');
      expect((await getProgram(user))!.block.startsOn).not.toBe(week.block.startsOn);
      expect((await listOf(user))[0]).toMatchObject({ scope: ChangeScope.Week });

      const { status } = await undoResult(user, accepted.result.changeSetId!);

      expect(status).toBe(HttpStatus.Ok);
      const restored = (await getProgram(user))!;
      expect(restored.block.startsOn).toBe(PROGRAM_STARTS_ON);
      expect(restored.sessions.map(({ date, focus }) => [date, focus])).toEqual(
        week.sessions.map(({ date, focus }) => [date, focus]),
      );
      expect(restored.sessions.map(({ exercises }) => exercises)).toEqual(
        week.sessions.map(({ exercises }) => exercises),
      );
      expect(await blockRowsOf(api, user.userId)).toHaveLength(2);
    });

    describe('is refused, with nothing stored,', () => {
      it('when the window has passed', async () => {
        const { user, changeSetId } = await acceptedLighten();
        const rows = await sessionRowsOf(api, user.userId);
        clock = new Date(clock.getTime() + (UNDO_WINDOW_HOURS + 1) * MS_PER_HOUR);

        const { status, result } = await undoResult(user, changeSetId);

        expect(status).toBe(HttpStatus.UnprocessableEntity);
        expect(result).toMatchObject({
          status: RecordStatus.Rejected,
          reason: ChangeSetRejection.WindowPassed,
        });
        expect(await sessionRowsOf(api, user.userId)).toEqual(rows);
      });

      it('but is allowed at exactly the end of the window', async () => {
        const { user, changeSetId } = await acceptedLighten();
        clock = new Date(clock.getTime() + UNDO_WINDOW_HOURS * MS_PER_HOUR);

        const { status } = await undoResult(user, changeSetId);

        expect(status).toBe(HttpStatus.Ok);
      });

      it('when a Session it made has logged sets', async () => {
        const { user, changeSetId } = await acceptedLighten();
        const lower = await readSessionOf(user, (await lowerOf(user)).id);
        await logSets(user, lower.id, mainExerciseOf(lower).exerciseId, {
          weightKg: 40,
          reps: 8,
          rpes: [7],
        });
        const rows = await sessionRowsOf(api, user.userId);

        const { status, result } = await undoResult(user, changeSetId);

        expect(status).toBe(HttpStatus.UnprocessableEntity);
        expect(result).toMatchObject({ reason: ChangeSetRejection.SessionStarted });
        expect(await sessionRowsOf(api, user.userId)).toEqual(rows);
      });

      it('when another change replaced a Session it made (last in, first out)', async () => {
        const { user, changeSetId } = await acceptedLighten();
        const [made] = (await sessionRowsOf(api, user.userId)).filter(
          ({ supersedesId }) => supersedesId !== null,
        );
        // Another change's revision of the same Session, with the exercises a real one carries.
        const newer = crypto.randomUUID();
        await api.db.insert(session).values({
          ...made!,
          id: newer,
          revision: made!.revision + 1,
          supersedesId: made!.id,
        });
        await api.db.insert(sessionExercise).values(
          (await exerciseRowsOf(api, made!.id)).map((row) => ({
            ...row,
            id: crypto.randomUUID(),
            sessionId: newer,
          })),
        );

        const { status, result } = await undoResult(user, changeSetId);

        expect(status).toBe(HttpStatus.UnprocessableEntity);
        expect(result).toMatchObject({ reason: ChangeSetRejection.Changed });
      });
    });

    it('answers 404 for an unknown id, a malformed id and another person`s Change set, and 401 without a token', async () => {
      const { user, changeSetId } = await acceptedLighten();
      const stranger = await newUser(api);

      expect((await undo(user, crypto.randomUUID())).status).toBe(HttpStatus.NotFound);
      expect((await undo(user, 'nope')).status).toBe(HttpStatus.NotFound);
      expect((await undo(stranger, changeSetId)).status).toBe(HttpStatus.NotFound);
      expect(await listOf(stranger)).toEqual([]);
      const anonymous = await user.call(
        HttpMethod.Post,
        changeSetPath(changeSetId, ChangeSetSubpath.Undo),
        undefined,
        false,
      );
      expect(anonymous.status).toBe(HttpStatus.Unauthorized);
    });
  });

  describe('correcting a Check-in', () => {
    it('stores a newer Check-in, keeps the older one, and the newer one is the latest of its day', async () => {
      const { user } = await player();
      await postPoorCheckin(user, SAT);
      const correction = checkinOf(SAT, { sleep: 4, soreness: 4, energy: 4 });

      const { status, result } = await postCorrection(user, correction);

      expect(status).toBe(HttpStatus.Ok);
      expect(result).toMatchObject({ status: RecordStatus.Saved, recorded: true });
      expect(
        await api.db.select().from(checkin).where(eq(checkin.userId, user.userId)),
      ).toHaveLength(2);
      expect(await getLatestCheckin(user)).toMatchObject({ id: correction.id, sleep: 4 });
    });

    it('ignores a replay of the same correction', async () => {
      const { user } = await player();
      await postPoorCheckin(user, SAT);
      const correction = checkinOf(SAT, { sleep: 4, soreness: 4, energy: 4 });
      await postCorrection(user, correction);

      const again = await postCorrection(user, correction);

      expect(again.result).toMatchObject({ status: RecordStatus.Saved, recorded: false });
      expect(
        await api.db.select().from(checkin).where(eq(checkin.userId, user.userId)),
      ).toHaveLength(2);
    });

    it('stops a suggestion built on the old answers from showing or being accepted, and a poor correction raises a new one', async () => {
      const { user } = await player();
      await postPoorCheckin(user, SAT);
      const old = await adaptationOf(user, AdaptationRule.PoorCheckin);

      await postCorrection(user, checkinOf(SAT, { sleep: 4, soreness: 4, energy: 4 }));

      expect(await pendingRules(user)).not.toContain(AdaptationRule.PoorCheckin);
      const refused = await postAccept(user, old);
      expect(refused.status).toBe(HttpStatus.UnprocessableEntity);
      expect(refused.result).toMatchObject({ reason: AdaptationRejection.Stale });

      await postCorrection(user, checkinOf(SAT, { sleep: 1, soreness: 1, energy: 1 }));

      const fresh = await adaptationOf(user, AdaptationRule.PoorCheckin);
      expect(fresh.id).not.toBe(old.id);
    });

    it('is refused when the person has no Check-in for that day', async () => {
      const { user } = await player();

      const { status, result } = await postCorrection(user, checkinOf(SAT));

      expect(status).toBe(HttpStatus.UnprocessableEntity);
      expect(result).toEqual({
        status: RecordStatus.Rejected,
        reason: CorrectCheckinRejection.NoCheckin,
      });
    });

    it('is refused for a day more than a week back, or in the future, and allowed seven days back', async () => {
      const { user } = await player();
      const sevenBack = '2026-10-31';
      const eightBack = '2026-10-30';
      await postCheckinOn(user, sevenBack);
      await postCheckinOn(user, eightBack);
      await postCheckinOn(user, '2026-11-08');

      expect((await postCorrection(user, checkinOf(sevenBack))).status).toBe(HttpStatus.Ok);
      expect((await postCorrection(user, checkinOf(eightBack))).result).toMatchObject({
        reason: CorrectCheckinRejection.TooOld,
      });
      expect((await postCorrection(user, checkinOf('2026-11-08'))).result).toMatchObject({
        reason: CorrectCheckinRejection.TooOld,
      });
    });

    it('answers 400 for a body that is not a Check-in, and 409 for an id that belongs to someone else', async () => {
      const { user } = await player();
      const other = await programUser(api, { submission: padelPersona() });
      const theirs = checkinOf(SAT);
      await postCheckinOn(other, SAT, theirs.id);
      await postCheckinOn(user, SAT);

      const bad = await user.call(HttpMethod.Post, `${ApiPath.Checkins}/correct`, { sleep: 9 });
      expect(bad.status).toBe(HttpStatus.BadRequest);
      expect((await user.call(HttpMethod.Post, `${ApiPath.Checkins}/correct`, theirs)).status).toBe(
        HttpStatus.Conflict,
      );
    });

    it('keeps every Check-in row in the data export, with the Change sets beside them', async () => {
      const { user } = await acceptedLighten();
      await postCorrection(user, checkinOf(SAT, { sleep: 4, soreness: 4, energy: 4 }));

      const exported = userExportSchema.parse(
        await (await user.call(HttpMethod.Get, ApiPath.MeExport)).json(),
      );

      expect(exported.checkins).toHaveLength(2);
      expect(exported.changeSets).toHaveLength(1);
      expect(exported.changeSets[0]).toMatchObject({
        trigger: AdaptationRule.PoorCheckin,
        undoneAt: null,
      });
      expect(exported.changeSets[0]!.sessionIds).toHaveLength(1);
    });
  });
});

/** A Check-in for `date` with every answer 3, as the table owner would not: through the API. */
async function postCheckinOn(user: FixtureUser, date: string, id: string = crypto.randomUUID()) {
  const response = await user.call(HttpMethod.Post, ApiPath.Checkins, {
    id,
    date,
    sleep: 3,
    soreness: 3,
    energy: 3,
  });
  if (response.status !== HttpStatus.Ok) throw new Error(`check-in failed: ${response.status}`);
}
