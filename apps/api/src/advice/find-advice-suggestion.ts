import { AdviceTopicKind, type AdviceTopic } from '@stamina/contracts';
import { AdaptationRule, DAYS_IN_WEEK, addDays } from '@stamina/domain';
import { and, asc, eq, inArray, isNull } from 'drizzle-orm';
import { readChangeOptionsIn } from '../adaptations/read-change-options.ts';
import { adaptation, adaptationDecision, session } from '../db/schema.ts';
import type { UserTx } from '../db/types.ts';

/**
 * The id of a pending suggestion about this topic that the person can change the plan through,
 * or `null`. Only an Event, a day and a week can have one: an Event's own suggestion (raised on
 * it), or one about the Session on that day or in that week. The rules choose it (never the
 * model) and only when the Change flow has an Option to offer for it, so a button that appears
 * always leads somewhere. Oldest first. The caller reads as the user.
 */
export async function findAdviceSuggestion(
  tx: UserTx,
  userId: string,
  topic: AdviceTopic,
  now: Date,
): Promise<string | null> {
  if (
    topic.kind !== AdviceTopicKind.Event &&
    topic.kind !== AdviceTopicKind.Day &&
    topic.kind !== AdviceTopicKind.Week
  ) {
    return null;
  }
  const pending = await tx
    .select({ row: adaptation })
    .from(adaptation)
    .leftJoin(adaptationDecision, eq(adaptationDecision.adaptationId, adaptation.id))
    .where(
      and(
        eq(adaptation.userId, userId),
        eq(adaptation.ruleId, AdaptationRule.UnplannedActivity),
        isNull(adaptationDecision.adaptationId),
      ),
    )
    .orderBy(asc(adaptation.createdAt), asc(adaptation.triggerKey));

  const sessionIds = pending.flatMap(({ row }) => row.basis.map(({ sessionId }) => sessionId));
  const dates = new Map(
    sessionIds.length === 0
      ? []
      : (
          await tx
            .select({ id: session.id, date: session.date })
            .from(session)
            .where(inArray(session.id, sessionIds))
        ).map(({ id, date }) => [id, date]),
  );
  const about = ({ row }: (typeof pending)[number]): boolean => {
    if (topic.kind === AdviceTopicKind.Event) return row.triggerKey === topic.activityId;
    const date = dates.get(row.basis[0]?.sessionId ?? '');
    if (date === undefined) return false;
    return topic.kind === AdviceTopicKind.Day
      ? date === topic.date
      : date >= topic.startsOn && date <= addDays(topic.startsOn, DAYS_IN_WEEK - 1);
  };

  for (const candidate of pending.filter(about)) {
    const options = await readChangeOptionsIn(tx, userId, candidate.row.id, now);
    if (options !== null && options.length > 0) return candidate.row.id;
  }
  return null;
}
