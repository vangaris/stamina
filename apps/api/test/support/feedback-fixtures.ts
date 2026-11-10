import {
  ApiPath,
  FeedbackSubpath,
  HttpMethod,
  feedbackPath,
  feedbackPromptSchema,
  invitesResponseSchema,
  recordFeedbackResultSchema,
  type AnswerWeek4,
  type InvitesResponse,
  type SubmitFeedback,
} from '@stamina/contracts';
import { eq } from 'drizzle-orm';
import { profile } from '../../src/db/schema.ts';
import { activityOf, postActivity } from './activity-fixtures.ts';
import { checkinOf, postCheckin } from './checkin-fixtures.ts';
import {
  saveProfileFor,
  consentToBoth,
  newUser,
  type FixtureUser,
  type TestApi,
} from './safety-fixtures.ts';

/** A note as the device would send it: a fresh id and a short message. */
export const feedbackOf = (overrides: Partial<SubmitFeedback> = {}): SubmitFeedback => ({
  id: crypto.randomUUID(),
  message: 'The Session timer is easy to miss.',
  ...overrides,
});

/** A week-4 answer as the device would send it: a fresh id, yes, NPS 9, no note. */
export const week4Of = (overrides: Partial<AnswerWeek4> = {}): AnswerWeek4 => ({
  id: crypto.randomUUID(),
  wouldPay: true,
  nps: 9,
  ...overrides,
});

/** Calls `POST /feedback`. */
export async function postFeedback(user: FixtureUser, body: unknown) {
  const response = await user.call(HttpMethod.Post, feedbackPath(), body);
  return { status: response.status, body: (await response.json()) as unknown };
}

/** Calls `POST /feedback/week4`. */
export async function postWeek4(user: FixtureUser, body: unknown) {
  const response = await user.call(HttpMethod.Post, feedbackPath(FeedbackSubpath.Week4), body);
  return { status: response.status, body: (await response.json()) as unknown };
}

/** Calls `GET /feedback/prompt` and answers whether the week-4 prompt is due. */
export async function isPromptDue(user: FixtureUser): Promise<boolean> {
  const response = await user.call(HttpMethod.Get, feedbackPath(FeedbackSubpath.Prompt));
  if (response.status !== 200) throw new Error(`get prompt failed: ${response.status}`);
  return feedbackPromptSchema.parse(await response.json()).due;
}

/** Calls `GET /invites`. */
export async function getInvites(user: FixtureUser): Promise<InvitesResponse> {
  const response = await user.call(HttpMethod.Get, ApiPath.Invites);
  if (response.status !== 200) throw new Error(`get invites failed: ${response.status}`);
  return invitesResponseSchema.parse(await response.json());
}

/** The codes of an eligible answer; fails the test helper when the person is not eligible. */
export const codesOf = (answer: InvitesResponse): string[] => {
  if (!answer.eligible) throw new Error('not eligible');
  return answer.invites.map(({ code }) => code);
};

/** The result of a feedback write, parsed (only for a `200`). */
export const parseRecorded = (body: unknown) => recordFeedbackResultSchema.parse(body);

/** A person with a profile and both consents, who has done nothing yet (not active). */
export async function onboardedUser(api: TestApi): Promise<FixtureUser> {
  const user = await newUser(api);
  await saveProfileFor(api, user);
  await consentToBoth(user);
  return user;
}

/** An onboarded person who sent a Check-in on `date`: active by that signal. */
export async function activeByCheckin(api: TestApi, date: string): Promise<FixtureUser> {
  const user = await onboardedUser(api);
  if ((await postCheckin(user, checkinOf(date))).status !== 200) throw new Error('check-in failed');
  return user;
}

/** An onboarded person who logged an Activity on `date`: active by that signal. */
export async function activeByActivity(api: TestApi, date: string): Promise<FixtureUser> {
  const user = await onboardedUser(api);
  if ((await postActivity(user, activityOf(date))).status !== 200)
    throw new Error('activity failed');
  return user;
}

/** Moves the day the person's profile was created (day 1 of their weeks), as the table owner. */
export async function createProfileAt(api: TestApi, user: FixtureUser, createdAt: Date) {
  await api.db.update(profile).set({ createdAt }).where(eq(profile.userId, user.userId));
}
