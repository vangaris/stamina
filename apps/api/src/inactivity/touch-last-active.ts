import { and, eq, lt } from 'drizzle-orm';
import { appUser } from '../db/schema.ts';
import type { UserTx } from '../db/types.ts';
import { LAST_ACTIVE_TOUCH_INTERVAL_MS } from './config.ts';

/**
 * Records that the person is active now, and clears a pending inactivity warning (they came
 * back). One conditional update that changes nothing unless the last touch is older than
 * `LAST_ACTIVE_TOUCH_INTERVAL_MS`, so calling it on every `GET /me` costs a primary-key lookup.
 */
export async function touchLastActive(tx: UserTx, userId: string, now: Date): Promise<void> {
  await tx
    .update(appUser)
    .set({ lastActiveAt: now, inactivityWarnedAt: null })
    .where(
      and(
        eq(appUser.id, userId),
        lt(appUser.lastActiveAt, new Date(now.getTime() - LAST_ACTIVE_TOUCH_INTERVAL_MS)),
      ),
    );
}
