import {
  ActivitySubpath,
  ApiPath,
  ChangeSetSubpath,
  HttpMethod,
  RecordStatus,
  SportKind,
  activityPath,
  cancelEventPath,
  changeSetPath,
  type UserExport,
} from '@stamina/contracts';
import {
  AdaptationRule,
  EventKind,
  LaunchSport,
  SessionFocus,
  StopFlag,
  WEEK4_PROMPT_FIRST_DAY,
  addDays,
} from '@stamina/domain';
import { and, eq } from 'drizzle-orm';
import { sportRequest } from '../../src/db/schema.ts';
import { EXERCISE_DATA_DIR } from '../../src/exercises/node.ts';
import {
  adaptationOf,
  postAccept,
  postHardActivity,
  postPoorCheckin,
} from './adaptation-fixtures.ts';
import {
  getReady,
  mealLogOf,
  postMealLog,
  postWater,
  putSetup,
  setupOf,
  waterOf,
} from './nutrition-fixtures.ts';
import {
  PROGRAM_NOW,
  approveSport,
  libraryById,
  padelPersona,
  programUser,
} from './program-fixtures.ts';
import { postWeighIn } from './progress-fixtures.ts';
import { reminderSettingsOf, saveReminders } from './reminder-fixtures.ts';
import type { FixtureUser, TestApi } from './safety-fixtures.ts';
import { createScratchDatabase } from './scratch-database.ts';
import { logSets, mainExerciseOf, postFinish, sessionsOf } from './session-fixtures.ts';
import { postStopFlag, stopFlagOf } from './stop-flag-fixtures.ts';
import { startTestApi } from './test-api.ts';
import {
  feedbackOf,
  getInvites,
  postFeedback,
  postWeek4,
  week4Of,
  createProfileAt,
} from './feedback-fixtures.ts';
import { issueInvite, validSubmission } from './profile-fixtures.ts';

const SAT = '2026-11-07';
const noon = (day: string, hour = 12) =>
  new Date(`${day}T${String(hour).padStart(2, '0')}:00:00.000Z`);

/**
 * The real API on a database of its own with the full exercise library and padel approved, and a
 * clock the test moves: what `seedEveryUserTable` needs to make a Program, Adaptations and meal
 * ideas through the normal flows.
 */
export async function startDataRightsApi() {
  const scratch = await createScratchDatabase(EXERCISE_DATA_DIR);
  let clock = PROGRAM_NOW;
  const api = await startTestApi({ databaseUrl: scratch.url, now: () => clock });
  await approveSport(api, LaunchSport.Padel);
  return {
    api,
    setClock(now: Date) {
      clock = now;
    },
    async close() {
      await api.close();
      await scratch.drop();
    },
  };
}

/**
 * One person with rows in every user-owned table, made only through the API's own flows (the
 * sport request is the one profile change at the end): profile, both consents, Screening, a
 * Program with its Blocks, Sessions and exercises, logged sets and a finished Session, an
 * Activity, a Check-in, an accepted Adaptation (so a suggestion, a decision and a Change set,
 * which is then undone), a stop flag, a
 * weigh-in, the Unlock Meals setup with a day of meal ideas, a water log, a meal log, the
 * reminder settings, a requested sport, the invites they issued, a note and a week-4 answer.
 */
export async function seedEveryUserTable(
  api: TestApi,
  setClock: (now: Date) => void,
): Promise<FixtureUser> {
  setClock(PROGRAM_NOW);
  const user = await programUser(api, { submission: padelPersona() });
  const { details } = await sessionsOf(user);

  // Sets and a finish on the Wednesday Session, which no suggestion below touches.
  const upper = details.find(({ focus }) => focus === SessionFocus.Upper);
  if (upper === undefined) throw new Error('no upper Session');
  await logSets(user, upper.id, mainExerciseOf(upper).exerciseId, {
    weightKg: 40,
    reps: 8,
    rpes: [7, 8],
  });
  await postFinish(user, upper.id, { id: crypto.randomUUID(), rpe: 6 });

  // An unplanned match and a poor Check-in on Saturday: an Adaptation, accepted.
  setClock(noon(SAT, 11));
  await postHardActivity(user, SAT);
  // A planned Event that the person then cancelled: an activity row and its cancel row.
  const eventId = crypto.randomUUID();
  const planned = await user.call(HttpMethod.Post, activityPath(ActivitySubpath.Events), {
    id: eventId,
    kind: EventKind.Tournament,
    sport: { kind: SportKind.Launch, sport: LaunchSport.Padel },
    date: addDays(SAT, 10),
    minutes: 120,
  });
  if (planned.status !== 200) throw new Error(`event failed: ${planned.status}`);
  const cancelled = await user.call(HttpMethod.Post, cancelEventPath(eventId));
  if (cancelled.status !== 200) throw new Error(`cancel event failed: ${cancelled.status}`);
  setClock(noon(SAT));
  await postPoorCheckin(user, SAT);
  const accepted = await postAccept(user, await adaptationOf(user, AdaptationRule.PoorCheckin));
  if (accepted.status !== 200) throw new Error(`accept failed: ${accepted.status}`);
  // The accept made a Change set; undoing it gives the Undo table a row.
  if (accepted.result.status !== RecordStatus.Saved || accepted.result.changeSetId === null) {
    throw new Error('the accept made no Change set');
  }
  const undone = await user.call(
    HttpMethod.Post,
    changeSetPath(accepted.result.changeSetId, ChangeSetSubpath.Undo),
  );
  if (undone.status !== 200) throw new Error(`undo failed: ${undone.status}`);

  if ((await postWeighIn(user, { weightKg: 72.5, date: SAT })).status !== 200) {
    throw new Error('weigh-in failed');
  }

  if ((await putSetup(user, setupOf())).status !== 200) throw new Error('setup failed');
  await getReady(user, SAT);
  if ((await postWater(user, waterOf({ date: SAT }))).status !== 200)
    throw new Error('water failed');
  if ((await postMealLog(user, mealLogOf({ date: SAT }))).status !== 200) {
    throw new Error('meal log failed');
  }
  await saveReminders(user, reminderSettingsOf());
  await postStopFlag(user, stopFlagOf(StopFlag.NewPain, SAT));

  // Asking for a sport that is not in the catalogue is what makes a sport request.
  const asked = await user.call(
    HttpMethod.Post,
    ApiPath.Profile,
    validSubmission({
      sport: { kind: SportKind.Other, name: 'Seed Roundnet' },
      inviteCode: await issueInvite(api.db),
    }),
  );
  if (asked.status !== 200) throw new Error(`sport request failed: ${asked.status}`);
  const requests = await api.db
    .select()
    .from(sportRequest)
    .where(and(eq(sportRequest.userId, user.userId)));
  if (requests.length === 0) throw new Error('no sport request made');

  // The person is active by now, so they have invites to share; they sent a note and, on day 22
  // of their weeks (their profile is moved back to make it so: Saturday is the 22nd day since it), answered the week-4 prompt.
  if (!(await getInvites(user)).eligible) throw new Error('no invites issued');
  if ((await postFeedback(user, feedbackOf())).status !== 200) throw new Error('feedback failed');
  await createProfileAt(
    api,
    user,
    new Date(addDays(SAT, -(WEEK4_PROMPT_FIRST_DAY - 1)) + 'T12:00:00.000Z'),
  );
  if ((await postWeek4(user, week4Of())).status !== 200) throw new Error('week-4 answer failed');

  // A Library exercise they do not want, saved last so no Program above is planned around it.
  const library = [...(await libraryById(user)).keys()];
  const disliked = await user.call(HttpMethod.Put, ApiPath.ExerciseDislikes, {
    exerciseIds: [library[0]],
  });
  if (disliked.status !== 200) throw new Error(`exercise dislike failed: ${disliked.status}`);
  const liked = await user.call(HttpMethod.Put, ApiPath.ExerciseLikes, {
    exerciseIds: [library[1]],
  });
  if (liked.status !== 200) throw new Error(`exercise like failed: ${liked.status}`);
  return user;
}

/** Whether a top-level key of the export holds anything: an array with entries, or a non-null value. */
export function exportHolds(exported: UserExport, key: keyof UserExport): boolean {
  const value = exported[key];
  return Array.isArray(value) ? value.length > 0 : value !== null && value !== undefined;
}
