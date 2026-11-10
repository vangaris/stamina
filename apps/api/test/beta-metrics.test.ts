import { AdaptationStatus, LaunchSport, MealLogStatus } from '@stamina/domain';
import { eq, sql } from 'drizzle-orm';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { session } from '../src/db/schema.ts';
import { withUser } from '../src/db/with-user.ts';
import { EXERCISE_DATA_DIR } from '../src/exercises/node.ts';
import { activityOf, insertActivity, postActivity } from './support/activity-fixtures.ts';
import {
  BETA_VIEWS,
  betaCalendar,
  checkinOn,
  commentOf,
  finishSessionOn,
  hoursBefore,
  mealOn,
  modelCallCosting,
  moveSession,
  noonOf,
  onboardedOn,
  playerOn,
  readView,
  resetBetaData,
  suggestionOf,
  week4Of,
  type BetaCalendar,
} from './support/beta-metrics-fixtures.ts';
import { checkinOf, postCheckin } from './support/checkin-fixtures.ts';
import { foodUser } from './support/nutrition-fixtures.ts';
import { approveSport } from './support/program-fixtures.ts';
import { queryRows } from './support/query-rows.ts';
import {
  PG_INSUFFICIENT_PRIVILEGE,
  newUser,
  type FixtureUser,
  type TestApi,
} from './support/safety-fixtures.ts';
import { createScratchDatabase, type ScratchDatabase } from './support/scratch-database.ts';
import { startTestApi } from './support/test-api.ts';

/** The beta metric views (migration 0019) through the real Postgres seam, on a database of their own. */
describe('beta metrics', () => {
  let api: TestApi;
  let scratch: ScratchDatabase;
  let calendar: BetaCalendar;

  beforeAll(async () => {
    scratch = await createScratchDatabase(EXERCISE_DATA_DIR);
    api = await startTestApi({ databaseUrl: scratch.url });
    await approveSport(api, LaunchSport.Padel);
  });
  afterAll(async () => {
    await api.close();
    await scratch.drop();
  });
  beforeEach(async () => {
    await resetBetaData(api);
    calendar = betaCalendar();
  });

  const view = (name: (typeof BETA_VIEWS)[number]) => readView(api, name);

  describe('activation', () => {
    it('is null with nobody whose day 7 has passed', async () => {
      await onboardedOn(api, calendar.ago(6));

      expect(await view('beta_activation')).toEqual({
        eligible_people: 0,
        activated_people: 0,
        activation_pct: null,
      });
    });

    it('counts a first Session on days 1..7 of people whose day 7 has passed', async () => {
      const inWindow = await playerOn(api, calendar.ago(10));
      await finishSessionOn(api, inWindow.user, inWindow.sessionIds[0]!, calendar.ago(10 - 6));
      const late = await playerOn(api, calendar.ago(10));
      await finishSessionOn(api, late.user, late.sessionIds[0]!, calendar.ago(10 - 7));
      await onboardedOn(api, calendar.ago(10));
      const boundary = await playerOn(api, calendar.ago(7));
      await finishSessionOn(api, boundary.user, boundary.sessionIds[0]!, calendar.ago(7));
      const notYet = await playerOn(api, calendar.ago(6));
      await finishSessionOn(api, notYet.user, notYet.sessionIds[0]!, calendar.ago(6));

      const row = await view('beta_activation');

      expect(row.eligible_people).toBe(4);
      expect(row.activated_people).toBe(2);
      expect(row.activation_pct).toBeCloseTo(50);
    });

    it('does not count a Check-in or an Activity as the first Session', async () => {
      const person = await onboardedOn(api, calendar.ago(10));
      await checkinOn(api, person, calendar.ago(9));
      await insertActivity(api, person, calendar.ago(9), 60);

      expect(await view('beta_activation')).toMatchObject({
        eligible_people: 1,
        activated_people: 0,
        activation_pct: 0,
      });
    });
  });

  describe('week-1 and week-4 retention', () => {
    it('is null with nobody whose windows have passed', async () => {
      await onboardedOn(api, calendar.ago(13));

      expect(await view('beta_retention')).toEqual({
        w1_eligible_people: 0,
        w1_retained_people: 0,
        w1_retention_pct: null,
        w4_eligible_people: 0,
        w4_retained_people: 0,
        w4_retention_pct: null,
      });
    });

    it('counts a Session, Check-in or Activity on days 8..14, among people whose day 14 has passed', async () => {
      const day1 = calendar.ago(20);
      const checkedIn = await onboardedOn(api, day1);
      await checkinOn(api, checkedIn, calendar.ago(20 - 7));
      const played = await onboardedOn(api, day1);
      await insertActivity(api, played, calendar.ago(20 - 13), 60);
      const trained = await playerOn(api, day1);
      await finishSessionOn(api, trained.user, trained.sessionIds[0]!, calendar.ago(20 - 10));
      const tooEarly = await onboardedOn(api, day1);
      await checkinOn(api, tooEarly, calendar.ago(20 - 6));
      const tooLate = await onboardedOn(api, day1);
      await insertActivity(api, tooLate, calendar.ago(20 - 14), 60);
      await onboardedOn(api, day1);
      const lastDay = await onboardedOn(api, calendar.ago(14));
      await checkinOn(api, lastDay, calendar.ago(14 - 13));
      const notYet = await onboardedOn(api, calendar.ago(13));
      await checkinOn(api, notYet, calendar.ago(13 - 8));

      const row = await view('beta_retention');

      expect(row.w1_eligible_people).toBe(7);
      expect(row.w1_retained_people).toBe(4);
      expect(row.w1_retention_pct).toBeCloseTo((100 * 4) / 7);
      expect(row.w4_eligible_people).toBe(0);
      expect(row.w4_retention_pct).toBeNull();
    });

    it('counts a Session, Check-in or Activity on days 22..28, among people whose day 28 has passed', async () => {
      const day1 = calendar.ago(28);
      const first = await onboardedOn(api, day1);
      await checkinOn(api, first, calendar.ago(28 - 21));
      const last = await onboardedOn(api, day1);
      await insertActivity(api, last, calendar.ago(28 - 27), 60);
      const trained = await playerOn(api, day1);
      await finishSessionOn(api, trained.user, trained.sessionIds[0]!, calendar.ago(28 - 24));
      const before = await onboardedOn(api, day1);
      await checkinOn(api, before, calendar.ago(28 - 20));
      const after = await onboardedOn(api, day1);
      await checkinOn(api, after, calendar.today);
      await onboardedOn(api, day1);
      const notYet = await onboardedOn(api, calendar.ago(27));
      await checkinOn(api, notYet, calendar.ago(27 - 21));

      const row = await view('beta_retention');

      expect(row.w4_eligible_people).toBe(6);
      expect(row.w4_retained_people).toBe(3);
      expect(row.w4_retention_pct).toBeCloseTo(50);
      expect(row.w1_eligible_people).toBe(7);
    });
  });

  describe('adherence', () => {
    it('is null with no user-week', async () => {
      await onboardedOn(api, calendar.ago(30));

      expect(await view('beta_adherence')).toEqual({ user_weeks: 0, adherence_pct: null });
    });

    it('averages done over planned per active user-week, counting the current revision only', async () => {
      const day1 = calendar.ago(30);
      // Week 0: three planned (one revised), two done. The revision replaces the third.
      const steady = await playerOn(api, day1);
      const [a, b, c] = steady.sessionIds as [string, string, string];
      await moveSession(api, a, calendar.ago(29));
      await moveSession(api, b, calendar.ago(28));
      await moveSession(api, c, calendar.ago(27));
      await finishSessionOn(api, steady.user, a, calendar.ago(29));
      await finishSessionOn(api, steady.user, b, calendar.ago(28));
      const [original] = await api.db.select().from(session).where(eq(session.id, c));
      await api.db.insert(session).values({
        ...original!,
        id: crypto.randomUUID(),
        revision: 2,
        supersedesId: c,
        date: calendar.ago(26),
      });
      // Week 0: one planned and done. Week 1: two planned, none done.
      const mixed = await playerOn(api, day1);
      const [d, e, f] = mixed.sessionIds as [string, string, string];
      await moveSession(api, d, calendar.ago(29));
      await moveSession(api, e, calendar.ago(22));
      await moveSession(api, f, calendar.ago(21));
      await finishSessionOn(api, mixed.user, d, calendar.ago(29));
      // Never active: planned Sessions with no signal do not count.
      await playerOn(api, day1);

      const row = await view('beta_adherence');

      expect(row.user_weeks).toBe(3);
      expect(row.adherence_pct).toBeCloseTo((100 * (2 / 3 + 1 + 0)) / 3);
    });

    it('counts a week only once its last day has passed', async () => {
      // Week 0 of a person is days 1..7: it is over from day 8.
      const over = await playerOn(api, calendar.ago(7));
      await moveSession(api, over.sessionIds[0]!, calendar.ago(1));
      await finishSessionOn(api, over.user, over.sessionIds[0]!, calendar.ago(1));
      const running = await playerOn(api, calendar.ago(6));
      await moveSession(api, running.sessionIds[0]!, calendar.ago(1));
      await finishSessionOn(api, running.user, running.sessionIds[0]!, calendar.ago(1));

      const row = await view('beta_adherence');

      expect(row.user_weeks).toBe(1);
      expect(row.adherence_pct).toBeCloseTo(100);
    });
  });

  describe('Check-in rate', () => {
    it('is null with nobody active with a day behind them', async () => {
      await onboardedOn(api, calendar.ago(10));
      const today = await onboardedOn(api, calendar.today);
      await checkinOn(api, today, calendar.today);

      expect(await view('beta_checkin_rate')).toEqual({
        people: 0,
        person_days: 0,
        checkin_days: 0,
        checkin_rate_pct: null,
      });
    });

    it('is days with a Check-in over days since day 1 up to yesterday, capped to the last 28 days', async () => {
      const capped = await onboardedOn(api, calendar.ago(40));
      for (const days of [28, 29, 10, 1]) await checkinOn(api, capped, calendar.ago(days));
      await checkinOn(api, capped, calendar.today);
      const recent = await onboardedOn(api, calendar.ago(3));
      await checkinOn(api, recent, calendar.ago(3));
      await checkinOn(api, recent, calendar.ago(2));
      await checkinOn(api, recent, calendar.ago(2));

      const row = await view('beta_checkin_rate');

      expect(row).toMatchObject({ people: 2, person_days: 28 + 3, checkin_days: 3 + 2 });
      expect(row.checkin_rate_pct).toBeCloseTo((100 * 5) / 31);
    });
  });

  describe('Adaptation acceptance', () => {
    it('is null with no suggestion shown', async () => {
      expect(await view('beta_adaptation_acceptance')).toEqual({
        shown_suggestions: 0,
        accepted_suggestions: 0,
        declined_suggestions: 0,
        adaptation_acceptance_pct: null,
      });
    });

    it('is accepted over shown, a pending one shown and not accepted', async () => {
      const person = await onboardedOn(api, calendar.ago(5));
      await suggestionOf(api, person, AdaptationStatus.Accepted);
      await suggestionOf(api, person, AdaptationStatus.Accepted);
      await suggestionOf(api, person, AdaptationStatus.Declined);
      await suggestionOf(api, person, null);

      expect(await view('beta_adaptation_acceptance')).toEqual({
        shown_suggestions: 4,
        accepted_suggestions: 2,
        declined_suggestions: 1,
        adaptation_acceptance_pct: 50,
      });
    });
  });

  describe('Meal Log rate', () => {
    it('is null with no Nutrition user logging', async () => {
      const notNutrition = await onboardedOn(api, calendar.ago(5));
      await mealOn(api, notNutrition, calendar.ago(2), 0, MealLogStatus.Ate);

      expect(await view('beta_meal_log_rate')).toEqual({
        logged_slots: 0,
        suggested_slots: 0,
        meal_log_rate_pct: null,
      });
    });

    it('is slots logged ate or something-else over the slots of the days the person logged, Nutrition users only', async () => {
      const eater = await foodUser(api);
      const yesterday = calendar.ago(1);
      const earlier = calendar.ago(2);
      // Three slots a day. Yesterday: ate, something else, skipped, plus a slot beyond the three.
      await mealOn(api, eater, yesterday, 0, MealLogStatus.Ate);
      await mealOn(api, eater, yesterday, 1, MealLogStatus.Other);
      await mealOn(api, eater, yesterday, 2, MealLogStatus.Skipped);
      await mealOn(api, eater, yesterday, 3, MealLogStatus.Ate);
      // Earlier: a slot skipped and then changed to ate: the latest tap wins; the other slots are not tapped.
      await mealOn(api, eater, earlier, 0, MealLogStatus.Skipped, new Date(noonOf(earlier)));
      await mealOn(
        api,
        eater,
        earlier,
        0,
        MealLogStatus.Ate,
        new Date(noonOf(earlier).getTime() + 60_000),
      );
      // Today is not over.
      await mealOn(api, eater, calendar.today, 0, MealLogStatus.Ate);
      // Someone without the Meals setup does not count.
      const other = await onboardedOn(api, calendar.ago(5));
      await mealOn(api, other, yesterday, 0, MealLogStatus.Ate);

      const row = await view('beta_meal_log_rate');

      expect(row).toMatchObject({ logged_slots: 3, suggested_slots: 6 });
      expect(row.meal_log_rate_pct).toBeCloseTo(50);
    });

    it('lets a later skip replace an earlier ate', async () => {
      const eater = await foodUser(api);
      await mealOn(
        api,
        eater,
        calendar.ago(1),
        0,
        MealLogStatus.Ate,
        new Date(noonOf(calendar.ago(1))),
      );
      await mealOn(
        api,
        eater,
        calendar.ago(1),
        0,
        MealLogStatus.Skipped,
        new Date(noonOf(calendar.ago(1)).getTime() + 60_000),
      );

      expect(await view('beta_meal_log_rate')).toMatchObject({
        logged_slots: 0,
        suggested_slots: 3,
        meal_log_rate_pct: 0,
      });
    });
  });

  describe('would pay and NPS', () => {
    const answerers = async (answers: readonly [boolean, number][]) => {
      for (const [wouldPay, nps] of answers) {
        await week4Of(api, await onboardedOn(api, calendar.ago(25)), wouldPay, nps);
      }
    };

    it('are zero and null with no answer', async () => {
      expect(await view('beta_would_pay')).toEqual({ would_pay_yes: 0, would_pay_answers: 0 });
      expect(await view('beta_nps')).toEqual({
        promoters: 0,
        passives: 0,
        detractors: 0,
        nps_answers: 0,
        nps: null,
      });
    });

    it('count the yes answers and all week-4 answers, never a comment', async () => {
      await answerers([
        [true, 10],
        [true, 9],
        [false, 8],
        [true, 7],
        [false, 6],
        [false, 0],
      ]);
      await commentOf(api, await onboardedOn(api, calendar.ago(25)));

      expect(await view('beta_would_pay')).toEqual({ would_pay_yes: 3, would_pay_answers: 6 });
    });

    it('score NPS as promoters 9..10 minus detractors 0..6 over answers, rounded', async () => {
      await answerers([
        [true, 10],
        [true, 9],
        [true, 8],
        [true, 7],
        [true, 6],
        [true, 0],
      ]);

      expect(await view('beta_nps')).toEqual({
        promoters: 2,
        passives: 2,
        detractors: 2,
        nps_answers: 6,
        nps: 0,
      });
    });

    it('round the NPS to a whole number, positive and negative', async () => {
      await answerers([
        [true, 10],
        [true, 9],
        [true, 7],
      ]);
      expect((await view('beta_nps'))['nps']).toBe(67);

      await resetBetaData(api);
      await answerers([
        [false, 9],
        [false, 6],
        [false, 3],
      ]);
      expect((await view('beta_nps'))['nps']).toBe(-33);
    });

    it('are 100 with only promoters and -100 with only detractors', async () => {
      await answerers([[true, 10]]);
      expect((await view('beta_nps'))['nps']).toBe(100);

      await resetBetaData(api);
      await answerers([[false, 6]]);
      expect((await view('beta_nps'))['nps']).toBe(-100);
    });
  });

  describe('the daily digest', () => {
    it('is one row of zeros and nulls on an empty beta', async () => {
      const row = await view('beta_digest');

      expect(row).toMatchObject({
        signups_24h: 0,
        signups_total: 0,
        checkins_24h: 0,
        active_people_7d: 0,
        ai_cost_usd: 0,
        activation_pct: null,
        w1_retention_pct: null,
        w4_retention_pct: null,
        adherence_pct: null,
        checkin_rate_pct: null,
        adaptation_acceptance_pct: null,
        meal_log_rate_pct: null,
        would_pay_yes: 0,
        would_pay_answers: 0,
        nps: null,
      });
    });

    it('counts sign-ups and Check-ins of the last 24 hours, active people of the last 7 days and the AI cost', async () => {
      const { now } = calendar;
      const fresh = await onboardedOn(api, calendar.today);
      await api.db.execute(
        sql`update profile set created_at = ${hoursBefore(now, 23).toISOString()} where user_id = ${fresh.userId}`,
      );
      const older = await onboardedOn(api, calendar.ago(10));
      await api.db.execute(
        sql`update profile set created_at = ${hoursBefore(now, 25).toISOString()} where user_id = ${older.userId}`,
      );
      await checkinOn(api, fresh, calendar.ago(1), hoursBefore(now, 1));
      await checkinOn(api, older, calendar.ago(7), hoursBefore(now, 25));
      const lastDay = await onboardedOn(api, calendar.ago(20));
      await insertActivity(api, lastDay, calendar.ago(6), 30);
      const tooOld = await onboardedOn(api, calendar.ago(20));
      await insertActivity(api, tooOld, calendar.ago(7), 30);
      await modelCallCosting(api, 1_500_000);
      await modelCallCosting(api, 250_000);

      const row = await view('beta_digest');

      expect(row).toMatchObject({
        signups_24h: 1,
        signups_total: 4,
        checkins_24h: 1,
        active_people_7d: 2,
        ai_cost_usd: 1.75,
      });
    });

    it('carries the same numbers as the metric views, with people made through the real endpoints', async () => {
      const day1 = calendar.ago(30);
      const mover = await onboardedOn(api, day1);
      const stranger = await newUser(api);
      expect((await postCheckin(mover, checkinOf(calendar.today))).status).toBe(200);
      expect((await postActivity(mover, activityOf(calendar.today))).status).toBe(200);
      expect(stranger.userId).not.toBe(mover.userId);
      await week4Of(api, mover, true, 10);
      await suggestionOf(api, mover, AdaptationStatus.Accepted);
      await suggestionOf(api, mover, null);
      const trained = await playerOn(api, day1);
      await moveSession(api, trained.sessionIds[0]!, calendar.ago(29));
      await finishSessionOn(api, trained.user, trained.sessionIds[0]!, calendar.ago(29));
      const eater = await foodUser(api);
      await mealOn(api, eater, calendar.ago(1), 0, MealLogStatus.Ate);

      const digest = await view('beta_digest');

      expect(digest).toMatchObject({
        signups_total: 3,
        checkins_24h: 1,
        active_people_7d: 1,
        activation_eligible_people: (await view('beta_activation'))['eligible_people'],
        activation_pct: (await view('beta_activation'))['activation_pct'],
        w1_retention_pct: (await view('beta_retention'))['w1_retention_pct'],
        w4_retention_pct: (await view('beta_retention'))['w4_retention_pct'],
        adherence_pct: (await view('beta_adherence'))['adherence_pct'],
        checkin_rate_pct: (await view('beta_checkin_rate'))['checkin_rate_pct'],
        adaptation_acceptance_pct: 50,
        meal_log_rate_pct: (100 * 1) / 3,
        would_pay_yes: 1,
        would_pay_answers: 1,
        nps: 100,
        nps_answers: 1,
      });
      expect(digest['activation_pct']).toBeCloseTo(50);
    });
  });

  describe('privacy', () => {
    let person: FixtureUser;
    beforeEach(async () => {
      person = await onboardedOn(api, calendar.ago(30));
      await checkinOn(api, person, calendar.ago(2));
    });

    it('does not let the app role read any metric view', async () => {
      for (const name of BETA_VIEWS) {
        await expect(
          withUser(api.db, person.userId, (tx) =>
            tx.execute(sql`select * from ${sql.identifier(name)}`),
          ),
        ).rejects.toMatchObject({ cause: { code: PG_INSUFFICIENT_PRIVILEGE } });
      }
    });

    it('has no privilege for the app role or PUBLIC on any metric view', async () => {
      const rows = await queryRows<{ grantee: string }>(
        api.db,
        sql`select distinct grantee from information_schema.role_table_grants
            where table_name like 'beta\_%' and table_schema = 'public'
              and grantee in ('stamina_app', 'PUBLIC')`,
      );

      expect(rows).toEqual([]);
    });

    it('answers one row of numbers per view, with no person-level column', async () => {
      const columns = await queryRows<{
        table_name: string;
        column_name: string;
        data_type: string;
      }>(
        api.db,
        sql`select table_name, column_name, data_type from information_schema.columns
            where table_schema = 'public' and table_name like 'beta\_%'`,
      );

      expect(new Set(columns.map(({ table_name }) => table_name))).toEqual(new Set(BETA_VIEWS));
      for (const { table_name, column_name, data_type } of columns) {
        expect(['bigint', 'integer', 'numeric'], `${table_name}.${column_name}`).toContain(
          data_type,
        );
        expect(column_name, table_name).not.toMatch(/(^|_)(id|ids|email|pseudonym|name|code)$/);
      }
      for (const name of BETA_VIEWS) await view(name);
    });
  });
});
