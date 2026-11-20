import type { TrainingStyleChoice } from '@stamina/contracts';
import { eq } from 'drizzle-orm';
import { profile } from '../db/schema.ts';
import type { Db, UserTx } from '../db/types.ts';
import { withUser } from '../db/with-user.ts';

/** The training style saved on the profile inside a user transaction; `null` when none or no profile. */
export async function readTrainingStyleValue(tx: UserTx, userId: string) {
  const [row] = await tx
    .select({ style: profile.trainingStyle })
    .from(profile)
    .where(eq(profile.userId, userId));
  return row?.style ?? null;
}

/** The signed-in user's training style. */
export async function readTrainingStyle(db: Db, userId: string): Promise<TrainingStyleChoice> {
  return { style: await withUser(db, userId, (tx) => readTrainingStyleValue(tx, userId)) };
}
