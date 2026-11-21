import { AdaptationRule, changeOptions, type ChangeOption } from '@stamina/domain';
import { withUser } from '../db/with-user.ts';
import type { Db, UserTx } from '../db/types.ts';
import { readAdaptationContext } from './read-adaptation-context.ts';
import { readAdaptation } from './read-adaptation.ts';

/**
 * The Options the rules offer for one of the user's suggestions now, inside a user transaction, or
 * `null` when the id is not theirs. Only a pending unplanned-Activity suggestion has Options; a
 * decided one, another rule's, a lapsed one, or one the rules cannot run for has none. Nothing is
 * stored.
 */
export async function readChangeOptionsIn(
  tx: UserTx,
  userId: string,
  adaptationId: string,
  now: Date,
): Promise<ChangeOption[] | null> {
  const stored = await readAdaptation(tx, userId, adaptationId);
  if (stored === null) return null;
  const { row, decision } = stored;
  if (
    decision !== null ||
    row.ruleId !== AdaptationRule.UnplannedActivity ||
    (row.validUntil !== null && row.validUntil < now.toISOString().slice(0, 10))
  ) {
    return [];
  }
  const context = await readAdaptationContext(tx, userId, now);
  return context === null ? [] : changeOptions(context, row);
}

/** `readChangeOptionsIn` as the signed-in user. */
export async function readChangeOptions(
  db: Db,
  userId: string,
  adaptationId: string,
  now: Date,
): Promise<ChangeOption[] | null> {
  return withUser(db, userId, (tx) => readChangeOptionsIn(tx, userId, adaptationId, now));
}
