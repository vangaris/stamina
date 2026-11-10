import { eq, sql } from 'drizzle-orm';
import { activity, checkin, profile, sessionLog } from '../db/schema.ts';
import type { UserTx } from '../db/types.ts';

/**
 * Whether the person is active: onboarded (has a profile) and has at least one Session log,
 * Activity or Check-in. The same signal the retention metrics use. Reads the person's own rows,
 * so it runs under `withUser`. Those are health-data tables: the caller must have passed the
 * health-data consent gate (`requireHealthConsent`) first.
 */
export async function isActivePerson(tx: UserTx, userId: string): Promise<boolean> {
  const [row] = await tx
    .select({ active: sql<boolean>`true` })
    .from(profile)
    .where(
      sql`${profile.userId} = ${userId} and (
        exists (select 1 from ${sessionLog} where ${eq(sessionLog.userId, userId)})
        or exists (select 1 from ${activity} where ${eq(activity.userId, userId)})
        or exists (select 1 from ${checkin} where ${eq(checkin.userId, userId)})
      )`,
    );
  return row !== undefined;
}
