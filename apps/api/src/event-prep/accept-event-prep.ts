import { EventPrepRefusal, RecordStatus, type AcceptEventPrepResult } from '@stamina/contracts';
import { AdaptationRule, ChangeItemKind, ChangeScope, RULES_VERSION } from '@stamina/domain';
import { reviseSessions } from '../adaptations/revise-sessions.ts';
import { lockUser } from '../db/lock-user.ts';
import { changeSet, changeSetItem } from '../db/schema.ts';
import type { Db } from '../db/types.ts';
import { withUser } from '../db/with-user.ts';
import { readProgram } from '../program/index.ts';
import { eventPrepHash } from './event-prep-hash.ts';
import { isEventPrepared } from './is-event-prepared.ts';
import { planForEvent } from './plan-for-event.ts';
import { toPrepChangeView } from './to-prep-change-view.ts';

/**
 * Reshapes the weeks toward one of the user's tournaments, as the rules compute it now (not as an
 * older draft showed it): every Session change is stored as a new revision of the Session it
 * replaces, and one Change set (rule `event-prep`, scope `program`) holds them all, so one Undo
 * restores the weeks. Refused with nothing stored when a veto holds (`Limited`, `NutritionOff`,
 * `Paused`, `TooLate`), when this event was already prepared for and not undone (`AlreadyPrepared`)
 * or when there is nothing to change. `null` when the id is not one of their planned tournaments.
 * Runs under `lockUser`, in one transaction, so the change and its record exist together or not at all.
 */
export async function acceptEventPrep(
  db: Db,
  userId: string,
  activityId: string,
  now: Date,
): Promise<AcceptEventPrepResult | null> {
  const today = now.toISOString().slice(0, 10);
  return withUser(db, userId, async (tx): Promise<AcceptEventPrepResult | null> => {
    await lockUser(tx, userId);
    const found = await planForEvent(tx, userId, activityId, now);
    if (found === null) return null;
    const rejected = (reason: EventPrepRefusal): AcceptEventPrepResult => ({
      status: RecordStatus.Rejected,
      reason,
    });
    if (found.plan.refusal !== null) return rejected(found.plan.refusal);
    if (await isEventPrepared(tx, userId, activityId)) {
      return rejected(EventPrepRefusal.AlreadyPrepared);
    }
    const { changes } = found.plan;
    if (changes.length === 0) return rejected(EventPrepRefusal.NothingToChange);

    const madeIds = await reviseSessions(
      tx,
      userId,
      changes.map(({ revision }) => revision),
    );
    const [stored] = await tx
      .insert(changeSet)
      .values({
        userId,
        trigger: AdaptationRule.EventPrep,
        scope: ChangeScope.Program,
        ruleIds: [AdaptationRule.EventPrep],
        rulesVersion: RULES_VERSION,
        inputsHash: await eventPrepHash(activityId),
        createdAt: now,
      })
      .returning({ id: changeSet.id });
    await tx.insert(changeSetItem).values(
      madeIds.map((refId, sequence) => ({
        changeSetId: stored!.id,
        userId,
        sequence,
        kind: ChangeItemKind.SessionRevision,
        refId,
      })),
    );
    return {
      status: RecordStatus.Saved,
      changeSetId: stored!.id,
      changes: changes.map(toPrepChangeView),
      program: await readProgram(tx, userId, today),
    };
  });
}
