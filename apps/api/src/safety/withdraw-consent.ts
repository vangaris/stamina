import type { ConsentState } from '@stamina/contracts';
import type { ConsentPurpose } from '@stamina/domain';
import { and, eq, isNull, sql } from 'drizzle-orm';
import { consent } from '../db/schema.ts';
import { lockUser } from '../db/lock-user.ts';
import type { Db } from '../db/types.ts';
import { withUser } from '../db/with-user.ts';
import { readGrantedPurposes } from './read-granted-purposes.ts';

/**
 * Takes one consent back: stamps `withdrawn_at` on the purpose's active grants, the only change the
 * app role may make to a consent row (once, null to a time). The history stays; nothing else is
 * deleted. Withdrawing a purpose that has no active grant changes nothing. Granting it again
 * later adds a new row, which the partial unique index on active grants allows. Takes the user
 * lock like `grantConsent`, so a grant and a withdrawal for one person never interleave.
 */
export async function withdrawConsent(
  db: Db,
  userId: string,
  purpose: ConsentPurpose,
): Promise<ConsentState> {
  return withUser(db, userId, async (tx) => {
    await lockUser(tx, userId);
    await tx
      .update(consent)
      .set({ withdrawnAt: sql`now()` })
      .where(
        and(eq(consent.userId, userId), eq(consent.purpose, purpose), isNull(consent.withdrawnAt)),
      );
    return { granted: await readGrantedPurposes(tx, userId) };
  });
}
