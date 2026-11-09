import { and, isNotNull, lt, lte } from 'drizzle-orm';
import { appUser } from '../db/schema.ts';
import type { Db } from '../db/types.ts';
import { inactivityCutoffs } from './inactivity-cutoffs.ts';

/**
 * Hard-deletes the accounts whose warning is at least the warning window old, that are still
 * past the inactivity limit and were not active since the warning. Everything the person owns
 * goes with the `app_user` row (foreign keys cascade), as in `deleteUser`; this runs on the owner
 * connection because no one is signed in. An account that was never warned is never matched.
 * Returns how many were deleted.
 */
export async function deleteInactiveAccounts(db: Db, now: Date): Promise<number> {
  const { deleteBefore, warnedBy } = inactivityCutoffs(now);
  const deleted = await db
    .delete(appUser)
    .where(
      and(
        isNotNull(appUser.inactivityWarnedAt),
        lte(appUser.inactivityWarnedAt, warnedBy),
        lt(appUser.lastActiveAt, deleteBefore),
        lte(appUser.lastActiveAt, appUser.inactivityWarnedAt),
      ),
    )
    .returning({ id: appUser.id });
  return deleted.length;
}
