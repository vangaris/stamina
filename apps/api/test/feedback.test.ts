import {
  ApiPath,
  FeedbackSubpath,
  HttpMethod,
  RecordStatus,
  feedbackPath,
  userExportSchema,
} from '@stamina/contracts';
import {
  FEEDBACK_MESSAGE_MAX_LENGTH,
  FeedbackKind,
  MAX_NPS_SCORE,
  MIN_NPS_SCORE,
  WEEK4_PROMPT_FIRST_DAY,
  WEEK4_PROMPT_LAST_DAY,
} from '@stamina/domain';
import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { feedback } from '../src/db/schema.ts';
import type { UserTx } from '../src/db/types.ts';
import { withUser } from '../src/db/with-user.ts';
import { ApiErrorCode } from '../src/enums/api-error-code.ts';
import {
  createProfileAt,
  feedbackOf,
  isPromptDue,
  onboardedUser,
  postFeedback,
  postWeek4,
  week4Of,
} from './support/feedback-fixtures.ts';
import {
  PG_INSUFFICIENT_PRIVILEGE,
  newUser,
  type FixtureUser,
  type TestApi,
} from './support/safety-fixtures.ts';
import { startTestApi } from './support/test-api.ts';

/** Day 1 of every person here: the UTC day 2026-10-01 (late in the evening, to prove only the date counts). */
const CREATED_AT = new Date('2026-10-01T23:30:00.000Z');
/** The moment on day `day` of a person created at `CREATED_AT`. */
const onDay = (day: number, time = '12:00:00.000Z') => {
  const date = new Date(CREATED_AT);
  date.setUTCDate(date.getUTCDate() + day - 1);
  return new Date(`${date.toISOString().slice(0, 10)}T${time}`);
};

describe('feedback', () => {
  let api: TestApi;
  let clock = onDay(1);
  beforeAll(async () => {
    api = await startTestApi({ now: () => clock });
  });
  afterAll(() => api.close());

  const rowsOf = (user: FixtureUser) =>
    api.db.select().from(feedback).where(eq(feedback.userId, user.userId));
  /** A person whose day 1 is 2026-10-01. */
  const week4User = async () => {
    const user = await onboardedUser(api);
    await createProfileAt(api, user, CREATED_AT);
    return user;
  };

  describe('POST /feedback', () => {
    it('stores the trimmed note and answers 200 Saved', async () => {
      const user = await newUser(api);
      const entry = feedbackOf({ message: '  Add a rest timer please.  ' });

      const { status, body } = await postFeedback(user, entry);

      expect(status).toBe(200);
      expect(body).toEqual({ status: RecordStatus.Saved, recorded: true });
      const [row] = await rowsOf(user);
      expect(row).toMatchObject({
        id: entry.id,
        kind: FeedbackKind.Comment,
        message: 'Add a rest timer please.',
        wouldPay: null,
        nps: null,
      });
    });

    it('ignores a replay of an id, changing nothing', async () => {
      const user = await newUser(api);
      const entry = feedbackOf();
      await postFeedback(user, entry);

      const replay = await postFeedback(user, { ...entry, message: 'Something else.' });

      expect(replay.status).toBe(200);
      expect(replay.body).toEqual({ status: RecordStatus.Saved, recorded: false });
      const rows = await rowsOf(user);
      expect(rows).toHaveLength(1);
      expect(rows[0]!.message).toBe(entry.message);
    });

    it('accepts one character up to the longest note and refuses the rest, storing nothing', async () => {
      const user = await newUser(api);
      for (const message of ['x', 'y'.repeat(FEEDBACK_MESSAGE_MAX_LENGTH)]) {
        expect((await postFeedback(user, feedbackOf({ message }))).status).toBe(200);
      }
      expect(await rowsOf(user)).toHaveLength(2);

      const good = feedbackOf();
      const bad: unknown[] = [
        undefined,
        {},
        { ...good, id: 'x' },
        { ...good, message: '' },
        { ...good, message: '   \n ' },
        { ...good, message: 'z'.repeat(FEEDBACK_MESSAGE_MAX_LENGTH + 1) },
        { ...good, message: 5 },
        { id: good.id },
      ];
      for (const body of bad) {
        const response = await user.call(HttpMethod.Post, feedbackPath(), body);
        expect(response.status).toBe(400);
        expect(await response.json()).toEqual({ error: ApiErrorCode.InvalidRequest });
      }
      expect(await rowsOf(user)).toHaveLength(2);
    });

    it('counts the longest note after trimming', async () => {
      const user = await newUser(api);
      const message = `  ${'y'.repeat(FEEDBACK_MESSAGE_MAX_LENGTH)}  `;

      expect((await postFeedback(user, feedbackOf({ message }))).status).toBe(200);
    });

    it('answers 401 without a token', async () => {
      const user = await newUser(api);

      for (const [method, path] of [
        [HttpMethod.Post, feedbackPath()],
        [HttpMethod.Get, feedbackPath(FeedbackSubpath.Prompt)],
        [HttpMethod.Post, feedbackPath(FeedbackSubpath.Week4)],
      ] as const) {
        expect((await user.call(method, path, undefined, false)).status).toBe(401);
      }
    });

    it('works without a profile or health consent: it is not health data', async () => {
      const user = await newUser(api);

      expect((await postFeedback(user, feedbackOf())).status).toBe(200);
    });
  });

  describe('privacy', () => {
    it('answers 409 and changes nothing when the id is another person’s feedback', async () => {
      const user = await newUser(api);
      const stranger = await newUser(api);
      const theirs = feedbackOf();
      await postFeedback(stranger, theirs);

      const { status, body } = await postFeedback(user, theirs);

      expect(status).toBe(409);
      expect(body).toEqual({ error: ApiErrorCode.IdTaken });
      expect(await rowsOf(user)).toEqual([]);
    });

    it('never shows one person’s feedback to another, in rows or in the export', async () => {
      const user = await newUser(api);
      const stranger = await newUser(api);
      await postFeedback(stranger, feedbackOf({ message: 'Only for Vang.' }));

      const seen = await withUser(api.db, user.userId, (tx) => tx.select().from(feedback));
      const exported = userExportSchema.parse(
        await (await user.call(HttpMethod.Get, ApiPath.MeExport)).json(),
      );

      expect(seen).toEqual([]);
      expect(exported.feedback).toEqual([]);
    });

    it('lets the app role neither write another person’s rows nor change or delete its own', async () => {
      const user = await newUser(api);
      const stranger = await newUser(api);
      const entry = feedbackOf();
      await postFeedback(user, entry);

      await expect(
        withUser(api.db, stranger.userId, (tx) =>
          tx.insert(feedback).values({
            id: crypto.randomUUID(),
            userId: user.userId,
            kind: FeedbackKind.Comment,
            message: 'forged',
          }),
        ),
      ).rejects.toMatchObject({ cause: { code: PG_INSUFFICIENT_PRIVILEGE } });
      for (const change of [
        (tx: UserTx) =>
          tx.update(feedback).set({ message: 'edited' }).where(eq(feedback.id, entry.id)),
        (tx: UserTx) => tx.delete(feedback).where(eq(feedback.id, entry.id)),
      ]) {
        await expect(withUser(api.db, user.userId, change)).rejects.toMatchObject({
          cause: { code: PG_INSUFFICIENT_PRIVILEGE },
        });
      }
    });

    it('is part of the export oldest first, and goes with the account', async () => {
      const user = await week4User();
      clock = onDay(23);
      const note = feedbackOf();
      const answer = week4Of({ wouldPay: false, nps: 3, message: 'Too early to say.' });
      await postFeedback(user, note);
      await postWeek4(user, answer);

      const exported = userExportSchema.parse(
        await (await user.call(HttpMethod.Get, ApiPath.MeExport)).json(),
      );

      expect(exported.feedback).toEqual([
        {
          id: note.id,
          kind: FeedbackKind.Comment,
          message: note.message,
          wouldPay: null,
          nps: null,
          createdAt: expect.any(String),
        },
        {
          id: answer.id,
          kind: FeedbackKind.Week4,
          message: 'Too early to say.',
          wouldPay: false,
          nps: 3,
          createdAt: expect.any(String),
        },
      ]);
      expect((await user.call(HttpMethod.Delete, ApiPath.Me)).status).toBe(204);
      expect(await rowsOf(user)).toEqual([]);
    });
  });

  describe('the week-4 prompt', () => {
    it('is due on days 22 to 28 of the person’s weeks (day 1 is the UTC day the profile was created) and not before or after', async () => {
      const user = await week4User();
      const edges: [Date, boolean][] = [
        [onDay(1), false],
        [onDay(WEEK4_PROMPT_FIRST_DAY - 1, '23:59:59.999Z'), false],
        [onDay(WEEK4_PROMPT_FIRST_DAY, '00:00:00.000Z'), true],
        [onDay(25), true],
        [onDay(WEEK4_PROMPT_LAST_DAY, '23:59:59.999Z'), true],
        [onDay(WEEK4_PROMPT_LAST_DAY + 1, '00:00:00.000Z'), false],
        [onDay(60), false],
      ];

      for (const [moment, due] of edges) {
        clock = moment;
        expect([moment.toISOString(), await isPromptDue(user)]).toEqual([
          moment.toISOString(),
          due,
        ]);
      }
    });

    it('is not due for someone without a profile', async () => {
      const user = await newUser(api);
      clock = onDay(25);

      expect(await isPromptDue(user)).toBe(false);
    });

    it('stays due until answered and never returns once answered', async () => {
      const user = await week4User();
      clock = onDay(22);
      expect(await isPromptDue(user)).toBe(true);
      clock = onDay(27);
      expect(await isPromptDue(user)).toBe(true);

      expect((await postWeek4(user, week4Of())).status).toBe(200);

      expect(await isPromptDue(user)).toBe(false);
      clock = onDay(28);
      expect(await isPromptDue(user)).toBe(false);
    });

    it('is asked of each person on their own days', async () => {
      const early = await week4User();
      const late = await onboardedUser(api);
      await createProfileAt(api, late, onDay(10));
      clock = onDay(22);

      expect(await isPromptDue(early)).toBe(true);
      expect(await isPromptDue(late)).toBe(false);
    });
  });

  describe('POST /feedback/week4', () => {
    it('records one answer with its note and answers 200 Saved', async () => {
      const user = await week4User();
      clock = onDay(24);
      const answer = week4Of({ wouldPay: true, nps: 10, message: '  Great for padel.  ' });

      const { status, body } = await postWeek4(user, answer);

      expect(status).toBe(200);
      expect(body).toEqual({ status: RecordStatus.Saved, recorded: true });
      expect(await rowsOf(user)).toMatchObject([
        {
          id: answer.id,
          kind: FeedbackKind.Week4,
          wouldPay: true,
          nps: 10,
          message: 'Great for padel.',
        },
      ]);
    });

    it('accepts no note, and the lowest and highest score', async () => {
      clock = onDay(24);
      for (const nps of [MIN_NPS_SCORE, MAX_NPS_SCORE]) {
        const user = await week4User();

        const { status } = await postWeek4(user, week4Of({ nps, wouldPay: false }));

        expect(status).toBe(200);
        expect(await rowsOf(user)).toMatchObject([{ nps, wouldPay: false, message: null }]);
      }
    });

    it('ignores a replay of the answer’s own id', async () => {
      const user = await week4User();
      clock = onDay(24);
      const answer = week4Of();
      await postWeek4(user, answer);

      const replay = await postWeek4(user, { ...answer, wouldPay: false, nps: 0 });

      expect(replay).toEqual({
        status: 200,
        body: { status: RecordStatus.Saved, recorded: false },
      });
      expect(await rowsOf(user)).toMatchObject([{ wouldPay: true, nps: 9 }]);
    });

    it('rejects a second answer with 409, keeping the first', async () => {
      const user = await week4User();
      clock = onDay(24);
      const first = week4Of();
      await postWeek4(user, first);

      const second = await postWeek4(user, week4Of({ wouldPay: false, nps: 1 }));

      expect(second).toEqual({ status: 409, body: { error: ApiErrorCode.AlreadyAnswered } });
      expect(await rowsOf(user)).toMatchObject([{ id: first.id, wouldPay: true, nps: 9 }]);
    });

    it('stores one answer when two tabs answer at the same time', async () => {
      const user = await week4User();
      clock = onDay(24);

      const results = await Promise.all([
        postWeek4(user, week4Of()),
        postWeek4(user, week4Of({ wouldPay: false })),
      ]);

      expect(results.map(({ status }) => status).sort()).toEqual([200, 409]);
      expect(await rowsOf(user)).toHaveLength(1);
    });

    it('rejects an answer outside days 22 to 28 with 400 outside_window, storing nothing', async () => {
      const user = await week4User();
      for (const moment of [
        onDay(WEEK4_PROMPT_FIRST_DAY - 1, '23:59:59.999Z'),
        onDay(WEEK4_PROMPT_LAST_DAY + 1, '00:00:00.000Z'),
      ]) {
        clock = moment;

        const answer = await postWeek4(user, week4Of());

        expect(answer).toEqual({ status: 400, body: { error: ApiErrorCode.OutsideWindow } });
      }
      expect(await rowsOf(user)).toEqual([]);
    });

    it('rejects an answer from someone without a profile', async () => {
      const user = await newUser(api);
      clock = onDay(25);

      expect((await postWeek4(user, week4Of())).status).toBe(400);
    });

    it('answers 409 id_taken when the id is another person’s feedback', async () => {
      const user = await week4User();
      const stranger = await newUser(api);
      const theirs = feedbackOf();
      await postFeedback(stranger, theirs);
      clock = onDay(24);

      const { status, body } = await postWeek4(user, week4Of({ id: theirs.id }));

      expect(status).toBe(409);
      expect(body).toEqual({ error: ApiErrorCode.IdTaken });
      expect(await rowsOf(user)).toEqual([]);
    });

    it('answers 400 for a body that is not a valid answer, and stores nothing', async () => {
      const user = await week4User();
      clock = onDay(24);
      const good = week4Of();
      const bad: unknown[] = [
        undefined,
        {},
        { ...good, id: 'x' },
        { ...good, wouldPay: 'yes' },
        { ...good, wouldPay: undefined },
        { ...good, nps: MIN_NPS_SCORE - 1 },
        { ...good, nps: MAX_NPS_SCORE + 1 },
        { ...good, nps: 7.5 },
        { ...good, nps: '8' },
        { ...good, nps: undefined },
        { ...good, message: '' },
        { ...good, message: 'z'.repeat(FEEDBACK_MESSAGE_MAX_LENGTH + 1) },
      ];

      for (const body of bad) {
        const response = await user.call(
          HttpMethod.Post,
          feedbackPath(FeedbackSubpath.Week4),
          body,
        );
        expect(response.status).toBe(400);
        expect(await response.json()).toEqual({ error: ApiErrorCode.InvalidRequest });
      }
      expect(await rowsOf(user)).toEqual([]);
    });
  });
});
