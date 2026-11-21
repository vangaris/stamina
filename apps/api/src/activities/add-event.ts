import {
  ActivityRejection,
  RecordStatus,
  SportKind,
  type AddEvent,
  type AddEventResult,
} from '@stamina/contracts';
import {
  ActivitySource,
  AdaptationRule,
  Intensity,
  MAX_ACTIVITY_FUTURE_DAYS,
  MAX_PLANNED_EVENT_DAYS,
  activityLoad,
  activityRpe,
  daysBetween,
} from '@stamina/domain';
import { and, eq, isNull } from 'drizzle-orm';
import { refreshAdaptations } from '../adaptations/index.ts';
import { lockUser } from '../db/lock-user.ts';
import { activity, adaptation, adaptationDecision } from '../db/schema.ts';
import type { Db, UserTx } from '../db/types.ts';
import { withUser } from '../db/with-user.ts';
import { ActivityIdTakenError } from './activity-id-taken-error.ts';
import { toLoggedActivity } from './to-logged-activity.ts';

/** The id of the pending unplanned-Activity suggestion raised on this Event, or `null` when none. */
async function readSuggestionId(tx: UserTx, userId: string, activityId: string) {
  const [pending] = await tx
    .select({ id: adaptation.id })
    .from(adaptation)
    .leftJoin(adaptationDecision, eq(adaptationDecision.adaptationId, adaptation.id))
    .where(
      and(
        eq(adaptation.userId, userId),
        eq(adaptation.ruleId, AdaptationRule.UnplannedActivity),
        eq(adaptation.triggerKey, activityId),
        isNull(adaptationDecision.adaptationId),
      ),
    );
  return pending?.id ?? null;
}

/**
 * Plans one Event of the user (a padel match, a competition, a tournament or another sport's
 * event) as a hard Activity that has not been played: stored with source `event` and `planned`
 * false, so it carries no Load until played but takes the day for the rules, meals and the
 * Calendar. The day may be up to `MAX_PLANNED_EVENT_DAYS` ahead, and as early as yesterday (a
 * device clock behind UTC); anything else is `DateOutOfRange` and nothing is stored. Replays are
 * safe like `logActivity`. A new Event runs the Adaptation rules in the same transaction, and the
 * answer names the suggestion it raised (`suggestionId`) so the app can open the Change flow.
 * Runs under `lockUser`.
 */
export async function addEvent(
  db: Db,
  userId: string,
  entry: AddEvent,
  now: Date,
): Promise<AddEventResult> {
  return withUser(db, userId, async (tx) => {
    await lockUser(tx, userId);

    const [replay] = await tx.select().from(activity).where(eq(activity.id, entry.id));
    if (replay !== undefined) {
      return {
        status: RecordStatus.Saved,
        recorded: false,
        activity: toLoggedActivity(replay),
        suggestionId: await readSuggestionId(tx, userId, entry.id),
      };
    }

    const offset = daysBetween(now.toISOString().slice(0, 10), entry.date);
    if (offset < -MAX_ACTIVITY_FUTURE_DAYS || offset > MAX_PLANNED_EVENT_DAYS) {
      return { status: RecordStatus.Rejected, reason: ActivityRejection.DateOutOfRange };
    }

    const rpe = activityRpe(Intensity.Hard);
    const [stored] = await tx
      .insert(activity)
      .values({
        id: entry.id,
        userId,
        sportKind: entry.sport.kind,
        launchSport: entry.sport.kind === SportKind.Launch ? entry.sport.sport : null,
        otherSportName: entry.sport.kind === SportKind.Other ? entry.sport.name : null,
        date: entry.date,
        minutes: entry.minutes,
        intensity: Intensity.Hard,
        rpe,
        load: activityLoad(Intensity.Hard, entry.minutes),
        planned: false,
        hot: false,
        source: ActivitySource.Event,
        eventKind: entry.kind,
      })
      .onConflictDoNothing()
      .returning();
    if (stored === undefined) throw new ActivityIdTakenError();
    await refreshAdaptations(tx, userId, now);
    return {
      status: RecordStatus.Saved,
      recorded: true,
      activity: toLoggedActivity(stored),
      suggestionId: await readSuggestionId(tx, userId, entry.id),
    };
  });
}
