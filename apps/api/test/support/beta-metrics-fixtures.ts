import {
  MS_PER_DAY,
  addDays,
  AdaptationRule,
  AdaptationStatus,
  FeedbackKind,
} from '@stamina/domain';
import { eq, sql } from 'drizzle-orm';
import { AiPurpose } from '../../src/ai/enums/ai-purpose.ts';
import { LlmOutcome } from '../../src/ai/enums/llm-outcome.ts';
import {
  adaptation,
  adaptationDecision,
  checkin,
  feedback,
  llmCall,
  mealLog,
  profile,
  session,
  sessionLog,
} from '../../src/db/schema.ts';
import { programUser, padelPersona } from './program-fixtures.ts';
import { queryRows } from './query-rows.ts';
import type { FixtureUser, TestApi } from './safety-fixtures.ts';
import { sessionsOf } from './session-fixtures.ts';

/** The UTC day of `at` as `YYYY-MM-DD`. */
export const utcDayOf = (at: Date): string => at.toISOString().slice(0, 10);

/** Noon UTC of a day: far from midnight, so the timestamp reads as that day in any zone near UTC. */
export const noonOf = (day: string): Date => new Date(`${day}T12:00:00.000Z`);

/** The days of a beta metrics test, relative to the day the test started. */
export interface BetaCalendar {
  now: Date;
  today: string;
  /** The day `days` before today. */
  ago(days: number): string;
}

/**
 * The views read the database clock, so fixtures are dated from the real today and not from an
 * injected clock.
 */
export function betaCalendar(now: Date = new Date()): BetaCalendar {
  const today = utcDayOf(now);
  return { now, today, ago: (days) => addDays(today, -days) };
}

/** Removes every person (and with them all their rows) and every model call: each test starts empty. */
export async function resetBetaData(api: TestApi) {
  await api.db.execute(sql`delete from llm_call`);
  await api.db.execute(sql`delete from app_user`);
}

/**
 * A person who onboarded through the API on `day1` (their profile is back-dated on the owner
 * connection). `kind` picks a padel player with a Program (Sessions to log) or food only.
 */
export async function onboardedOn(
  api: TestApi,
  day1: string,
  kind: 'player' | 'food' = 'food',
): Promise<FixtureUser> {
  const user =
    kind === 'player'
      ? await programUser(api, { submission: padelPersona() })
      : await programUser(api, { foodOnly: true });
  await api.db
    .update(profile)
    .set({ createdAt: noonOf(day1) })
    .where(eq(profile.userId, user.userId));
  return user;
}

/** A player with their first Program week made; returns its Session ids in date order. */
export async function playerOn(api: TestApi, day1: string) {
  const user = await onboardedOn(api, day1, 'player');
  const { week } = await sessionsOf(user);
  return { user, sessionIds: week.sessions.map(({ id }) => id) };
}

/** Sets the date of one stored Session (Programs start tomorrow; metrics need other days). */
export async function moveSession(api: TestApi, sessionId: string, day: string) {
  await api.db.update(session).set({ date: day }).where(eq(session.id, sessionId));
}

/** Logs a Session as finished at noon on `day`, on the owner connection. */
export async function finishSessionOn(
  api: TestApi,
  user: FixtureUser,
  sessionId: string,
  day: string,
) {
  await api.db.insert(sessionLog).values({
    id: crypto.randomUUID(),
    userId: user.userId,
    sessionId,
    rpe: 6,
    minutes: 40,
    load: 240,
    finishedAt: noonOf(day),
  });
}

/** Stores a Check-in for `day`, optionally submitted at `submittedAt`. */
export async function checkinOn(api: TestApi, user: FixtureUser, day: string, submittedAt?: Date) {
  await api.db.insert(checkin).values({
    id: crypto.randomUUID(),
    userId: user.userId,
    date: day,
    sleep: 4,
    soreness: 2,
    energy: 3,
    ...(submittedAt ? { submittedAt } : {}),
  });
}

/** Stores a meal slot tap. */
export async function mealOn(
  api: TestApi,
  user: FixtureUser,
  day: string,
  slotIndex: number,
  status: (typeof mealLog.$inferInsert)['status'],
  createdAt: Date = noonOf(day),
) {
  await api.db.insert(mealLog).values({
    id: crypto.randomUUID(),
    userId: user.userId,
    date: day,
    slotIndex,
    status,
    createdAt,
  });
}

/** Stores a week-4 answer. */
export async function week4Of(api: TestApi, user: FixtureUser, wouldPay: boolean, nps: number) {
  await api.db.insert(feedback).values({
    id: crypto.randomUUID(),
    userId: user.userId,
    kind: FeedbackKind.Week4,
    wouldPay,
    nps,
  });
}

/** Stores a free-text note (never a metric input). */
export async function commentOf(api: TestApi, user: FixtureUser) {
  await api.db.insert(feedback).values({
    id: crypto.randomUUID(),
    userId: user.userId,
    kind: FeedbackKind.Comment,
    message: 'The rest timer is great',
  });
}

/** Stores one suggestion and, unless `decision` is null (pending), the person's answer to it. */
export async function suggestionOf(
  api: TestApi,
  user: FixtureUser,
  decision: AdaptationStatus.Accepted | AdaptationStatus.Declined | null,
) {
  const [row] = await api.db
    .insert(adaptation)
    .values({
      userId: user.userId,
      ruleId: AdaptationRule.PoorCheckin,
      triggerKey: crypto.randomUUID(),
      change: {} as never,
      params: {} as never,
      basis: [],
    })
    .returning({ id: adaptation.id });
  if (decision === null) return;
  await api.db
    .insert(adaptationDecision)
    .values({ adaptationId: row!.id, userId: user.userId, decision });
}

/** Stores one model call costing `costMicroUsd`. */
export async function modelCallCosting(api: TestApi, costMicroUsd: number) {
  await api.db.insert(llmCall).values({
    userPseudonym: null,
    purpose: AiPurpose.SessionPicks,
    model: 'test-model',
    inputTokens: 10,
    outputTokens: 10,
    costMicroUsd,
    outcome: LlmOutcome.Accepted,
  });
}

/** The hours-ago instant relative to `now`. */
export const hoursBefore = (now: Date, hours: number) =>
  new Date(now.getTime() - (hours * MS_PER_DAY) / 24);

/** The beta views as the owner reads them. */
export const BETA_VIEWS = [
  'beta_activation',
  'beta_retention',
  'beta_adherence',
  'beta_checkin_rate',
  'beta_adaptation_acceptance',
  'beta_meal_log_rate',
  'beta_would_pay',
  'beta_nps',
  'beta_digest',
] as const;

export type BetaView = (typeof BETA_VIEWS)[number];

/** The single row of a beta view with numbers as numbers (the driver returns numerics as strings). */
export async function readView(
  api: TestApi,
  view: BetaView,
): Promise<Record<string, number | null>> {
  const rows = await queryRows<Record<string, string | number | null>>(
    api.db,
    sql`select * from ${sql.identifier(view)}`,
  );
  if (rows.length !== 1) throw new Error(`${view} answered ${rows.length} rows`);
  return Object.fromEntries(
    Object.entries(rows[0]!).map(([column, value]) => [
      column,
      value === null ? null : Number(value),
    ]),
  );
}
