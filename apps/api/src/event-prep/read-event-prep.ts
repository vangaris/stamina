import type { EventPrepDraft } from '@stamina/contracts';
import { EventPrepRefusal } from '@stamina/contracts';
import type { Db } from '../db/types.ts';
import { withUser } from '../db/with-user.ts';
import { isEventPrepared } from './is-event-prepared.ts';
import { planForEvent } from './plan-for-event.ts';
import { toPrepChangeView } from './to-prep-change-view.ts';

/**
 * The draft of preparing for one of the user's tournaments: what would change, or why nothing
 * would (`refusal`). `null` when the id is not one of their planned tournaments. Reads only;
 * nothing is stored, so asking again is always safe. An event already prepared for (and not
 * undone) says `AlreadyPrepared` with no changes.
 */
export async function readEventPrep(
  db: Db,
  userId: string,
  activityId: string,
  now: Date,
): Promise<EventPrepDraft | null> {
  return withUser(db, userId, async (tx) => {
    const found = await planForEvent(tx, userId, activityId, now);
    if (found === null) return null;
    if (found.plan.refusal !== null) return { refusal: found.plan.refusal, changes: [] };
    if (await isEventPrepared(tx, userId, activityId)) {
      return { refusal: EventPrepRefusal.AlreadyPrepared, changes: [] };
    }
    const changes = found.plan.changes.map(toPrepChangeView);
    return { refusal: changes.length === 0 ? EventPrepRefusal.NothingToChange : null, changes };
  });
}
