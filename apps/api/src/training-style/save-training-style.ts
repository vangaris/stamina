import type { TrainingStyleChoice } from '@stamina/contracts';
import { eq, sql } from 'drizzle-orm';
import { lockUser } from '../db/lock-user.ts';
import { profile } from '../db/schema.ts';
import type { Db } from '../db/types.ts';
import { withUser } from '../db/with-user.ts';
import { NoProfileError } from './no-profile-error.ts';

/**
 * Sets (or clears, with `null`) the user's training style on their profile. Without a profile it
 * throws `NoProfileError` and stores nothing. The profile save never touches this column. Under
 * the user's lock, so a save and a Program generation never interleave.
 */
export async function saveTrainingStyle(
  db: Db,
  userId: string,
  { style }: TrainingStyleChoice,
): Promise<TrainingStyleChoice> {
  return withUser(db, userId, async (tx) => {
    await lockUser(tx, userId);
    const updated = await tx
      .update(profile)
      .set({ trainingStyle: style, updatedAt: sql`now()` })
      .where(eq(profile.userId, userId))
      .returning({ style: profile.trainingStyle });
    if (updated.length === 0) throw new NoProfileError();
    return { style: updated[0]!.style };
  });
}
