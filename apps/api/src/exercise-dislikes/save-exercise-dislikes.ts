import type { ExerciseDislikes } from '@stamina/contracts';
import { and, eq, inArray, notInArray } from 'drizzle-orm';
import { exercise, exerciseDislike, exerciseLike } from '../db/schema.ts';
import type { Db } from '../db/types.ts';
import { lockUser } from '../db/lock-user.ts';
import { withUser } from '../db/with-user.ts';
import { readExerciseDislikeIds } from './read-exercise-dislikes.ts';
import { UnknownExerciseError } from './unknown-exercise-error.ts';

/**
 * Replaces the user's disliked exercises with `exerciseIds` (the same list again changes nothing).
 * Every id must be in the library, else `UnknownExerciseError` and nothing is stored. A disliked
 * exercise leaves the likes: the latest choice wins. Under the
 * user's lock, so two saves at once end as one whole list, never a mix.
 */
export async function saveExerciseDislikes(
  db: Db,
  userId: string,
  { exerciseIds }: ExerciseDislikes,
): Promise<ExerciseDislikes> {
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
      .delete(exerciseDislike)
      .where(
        and(
          eq(exerciseDislike.userId, userId),
          exerciseIds.length === 0
            ? undefined
            : notInArray(exerciseDislike.exerciseId, exerciseIds),
        ),
      );
    if (exerciseIds.length > 0) {
      await tx
        .delete(exerciseLike)
        .where(and(eq(exerciseLike.userId, userId), inArray(exerciseLike.exerciseId, exerciseIds)));
      await tx
        .insert(exerciseDislike)
        .values(exerciseIds.map((exerciseId) => ({ userId, exerciseId })))
        .onConflictDoNothing();
    }
    return { exerciseIds: await readExerciseDislikeIds(tx, userId) };
  });
}
