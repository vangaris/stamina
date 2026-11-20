import type { ExerciseLikes } from '@stamina/contracts';
import { and, eq, inArray, notInArray } from 'drizzle-orm';
import { lockUser } from '../db/lock-user.ts';
import { exercise, exerciseDislike, exerciseLike } from '../db/schema.ts';
import type { Db } from '../db/types.ts';
import { withUser } from '../db/with-user.ts';
import { UnknownExerciseError } from '../exercise-dislikes/index.ts';
import { readExerciseLikeIds } from './read-exercise-likes.ts';

/**
 * Replaces the user's liked exercises with `exerciseIds` (the same list again changes nothing).
 * Every id must be in the library, else `UnknownExerciseError` and nothing is stored. A liked
 * exercise leaves the dislikes: the latest choice wins, so one exercise is never both. Under the
 * user's lock, so two saves at once end as one whole list, never a mix.
 */
export async function saveExerciseLikes(
  db: Db,
  userId: string,
  { exerciseIds }: ExerciseLikes,
): Promise<ExerciseLikes> {
  return withUser(db, userId, async (tx) => {
    await lockUser(tx, userId);
    if (exerciseIds.length > 0) {
      const known = await tx
        .select({ id: exercise.id })
        .from(exercise)
        .where(inArray(exercise.id, exerciseIds));
      if (known.length !== exerciseIds.length) throw new UnknownExerciseError();
    }
    await tx
      .delete(exerciseLike)
      .where(
        and(
          eq(exerciseLike.userId, userId),
          exerciseIds.length === 0 ? undefined : notInArray(exerciseLike.exerciseId, exerciseIds),
        ),
      );
    if (exerciseIds.length > 0) {
      await tx
        .delete(exerciseDislike)
        .where(
          and(eq(exerciseDislike.userId, userId), inArray(exerciseDislike.exerciseId, exerciseIds)),
        );
      await tx
        .insert(exerciseLike)
        .values(exerciseIds.map((exerciseId) => ({ userId, exerciseId })))
        .onConflictDoNothing();
    }
    return { exerciseIds: await readExerciseLikeIds(tx, userId) };
  });
}
