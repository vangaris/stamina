import { ChangeItemKind, RULES_VERSION, type ChangeScope } from '@stamina/domain';
import { changeSet, changeSetItem, type adaptation } from '../db/schema.ts';
import type { UserTx } from '../db/types.ts';
import { canonicalJson, hashText } from '../program/index.ts';

/**
 * Records one accepted Adaptation as a Change set: what raised it, how far it reached, the rules
 * version and a hash of what the rule read (the suggestion's rule, trigger, change and basis,
 * never any answer), and the Session rows it made, in order. Inserted in the transaction that
 * made the Sessions, so a change and its record exist together or not at all. Returns the id.
 */
export async function writeChangeSet(
  tx: UserTx,
  userId: string,
  accepted: typeof adaptation.$inferSelect,
  scope: ChangeScope,
  sessionIds: readonly string[],
  now: Date,
): Promise<string> {
  const inputsHash = await hashText(
    canonicalJson({
      ruleId: accepted.ruleId,
      triggerKey: accepted.triggerKey,
      ask: accepted.ask,
      change: accepted.change,
      basis: accepted.basis,
    }),
  );
  const [stored] = await tx
    .insert(changeSet)
    .values({
      userId,
      trigger: accepted.ruleId,
      scope,
      ruleIds: [accepted.ruleId],
      rulesVersion: RULES_VERSION,
      inputsHash,
      createdAt: now,
    })
    .returning({ id: changeSet.id });
  if (sessionIds.length > 0) {
    await tx.insert(changeSetItem).values(
      sessionIds.map((refId, sequence) => ({
        changeSetId: stored!.id,
        userId,
        sequence,
        kind: ChangeItemKind.SessionRevision,
        refId,
      })),
    );
  }
  return stored!.id;
}
