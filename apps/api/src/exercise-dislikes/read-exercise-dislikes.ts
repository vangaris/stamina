import type { ExerciseDislikes } from '@stamina/contracts';
import { eq } from 'drizzle-orm';
import { exerciseDislike } from '../db/schema.ts';
import type { Db, UserTx } from '../db/types.ts';
import { withUser } from '../db/with-user.ts';

/** The ids of the exercises the person disliked, sorted, read inside a user transaction. */
export async function readExerciseDislikeIds(tx: UserTx, userId: string): Promise<string[]> {
  const rows = await tx
    .select({ exerciseId: exerciseDislike.exerciseId })
    .from(exerciseDislike)
    .where(eq(exerciseDislike.userId, userId));
  return rows.map(({ exerciseId }) => exerciseId).sort();
}

/** The signed-in user's disliked exercises. */
export async function readExerciseDislikes(db: Db, userId: string): Promise<ExerciseDislikes> {
  return {
    exerciseIds: await withUser(db, userId, (tx) => readExerciseDislikeIds(tx, userId)),
  };
}
