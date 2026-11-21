import { EventPrepRefusal } from '@stamina/contracts';
import {
  ActivitySource,
  EventKind,
  EventPrepBlock,
  TrainingMode,
  planEventPrep,
  type EventPrepChange,
} from '@stamina/domain';
import { and, eq } from 'drizzle-orm';
import { isNotCancelled } from '../activities/index.ts';
import { readAdaptationContext } from '../adaptations/read-adaptation-context.ts';
import { readAdaptationSessions } from '../adaptations/read-adaptation-sessions.ts';
import { activity } from '../db/schema.ts';
import type { UserTx } from '../db/types.ts';
import { readStoredWeeks } from '../program/read-stored-weeks.ts';
import { readLatestScreening } from '../safety/read-latest-screening.ts';

export type EventPlan =
  { refusal: EventPrepRefusal; changes: [] } | { refusal: null; changes: EventPrepChange[] };

const REFUSAL_FOR_BLOCK: Record<EventPrepBlock, EventPrepRefusal> = {
  [EventPrepBlock.Limited]: EventPrepRefusal.Limited,
  [EventPrepBlock.NutritionOff]: EventPrepRefusal.NutritionOff,
  [EventPrepBlock.Paused]: EventPrepRefusal.Paused,
  [EventPrepBlock.TooLate]: EventPrepRefusal.TooLate,
};

/**
 * What preparing for one of the user's tournaments would change now, or `null` when the id is not
 * one of their planned tournaments (a played Activity, another kind of Event, a cancelled one or
 * someone else's). The vetoes come first and stop everything, nothing is read past them: training
 * paused or the rules unable to run (`Paused`, which includes a pausing stop flag, a Referred
 * Screening and no consent), Nutrition off after Screening, Limited mode. Then the pure rule
 * (`planEventPrep`) runs over the Sessions of the current and later stored weeks. Stores nothing.
 * The caller holds `lockUser` when it goes on to write.
 */
export async function planForEvent(
  tx: UserTx,
  userId: string,
  activityId: string,
  now: Date,
): Promise<{ eventDate: string; plan: EventPlan } | null> {
  const [event] = await tx
    .select({ date: activity.date })
    .from(activity)
    .where(
      and(
        eq(activity.id, activityId),
        eq(activity.userId, userId),
        eq(activity.source, ActivitySource.Event),
        eq(activity.eventKind, EventKind.Tournament),
        isNotCancelled(tx),
      ),
    );
  if (event === undefined) return null;

  const refused = (refusal: EventPrepRefusal): { eventDate: string; plan: EventPlan } => ({
    eventDate: event.date,
    plan: { refusal, changes: [] },
  });
  const context = await readAdaptationContext(tx, userId, now);
  if (context === null) return refused(EventPrepRefusal.Paused);
  const screening = await readLatestScreening(tx, userId);
  if (screening?.nutritionOff) return refused(EventPrepRefusal.NutritionOff);

  const weeks = (await readStoredWeeks(tx, userId)).filter(
    ({ startsOn }) => startsOn >= context.weekStartsOn,
  );
  const sessions = (
    await Promise.all(weeks.map((week) => readAdaptationSessions(tx, week.sessions)))
  ).flat();
  const plan = planEventPrep({
    sessions,
    eventDate: event.date,
    today: context.today,
    weekAnchor: context.weekStartsOn,
    limited: context.generation.mode === TrainingMode.Limited,
  });
  if (plan.status === 'blocked') return refused(REFUSAL_FOR_BLOCK[plan.reason]);
  return { eventDate: event.date, plan: { refusal: null, changes: plan.changes } };
}
