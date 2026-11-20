import type { ExerciseLikes } from '@stamina/contracts';
import { eq } from 'drizzle-orm';
import { exerciseLike } from '../db/schema.ts';
import type { Db, UserTx } from '../db/types.ts';
import { withUser } from '../db/with-user.ts';

/** The ids of the exercises the person liked, sorted, read inside a user transaction. */
export async function readExerciseLikeIds(tx: UserTx, userId: string): Promise<string[]> {
  const rows = await tx
    .select({ exerciseId: exerciseLike.exerciseId })
    .from(exerciseLike)
    .where(eq(exerciseLike.userId, userId));
  return rows.map(({ exerciseId }) => exerciseId).sort();
}

/** The signed-in user's liked exercises. */
export async function readExerciseLikes(db: Db, userId: string): Promise<ExerciseLikes> {
  return {
    exerciseIds: await withUser(db, userId, (tx) => readExerciseLikeIds(tx, userId)),
  };
}
