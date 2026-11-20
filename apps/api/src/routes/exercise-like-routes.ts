import { HttpStatus, exerciseLikesSchema } from '@stamina/contracts';
import { Hono } from 'hono';
import { authenticate, requireUserId, type TokenVerifier } from '../auth/index.ts';
import type { Db } from '../db/types.ts';
import { ApiErrorCode } from '../enums/api-error-code.ts';
import { UnknownExerciseError } from '../exercise-dislikes/index.ts';
import { readExerciseLikes, saveExerciseLikes } from '../exercise-likes/index.ts';
import type { AppEnv } from '../request-log.ts';

/**
 * The exercises the person likes: `GET /exercise-likes` reads the list and `PUT /exercise-likes`
 * replaces it (`{ exerciseIds }`, at most `MAX_EXERCISE_LIKES`, no repeats); every answer is the
 * stored list, sorted. A body that does not fit, or an id that is not in the library, is a `400`
 * and is never echoed. Liking an exercise removes its dislike. A like only shapes plans made after
 * it, ranking the exercise ahead of otherwise equal candidates; a safety exclusion always wins.
 */
export function exerciseLikeRoutes({ db, auth }: { db: Db; auth: TokenVerifier }) {
  const routes = new Hono<AppEnv>();

  routes.get('/', authenticate(auth), async (c) => {
    return c.json(exerciseLikesSchema.parse(await readExerciseLikes(db, requireUserId(c))));
  });

  routes.put('/', authenticate(auth), async (c) => {
    const body = exerciseLikesSchema.safeParse(await c.req.json().catch(() => undefined));
    if (!body.success) {
      return c.json({ error: ApiErrorCode.InvalidRequest }, HttpStatus.BadRequest);
    }
    try {
      const saved = await saveExerciseLikes(db, requireUserId(c), body.data);
      return c.json(exerciseLikesSchema.parse(saved));
    } catch (error) {
      if (error instanceof UnknownExerciseError) {
        return c.json({ error: ApiErrorCode.InvalidRequest }, HttpStatus.BadRequest);
      }
      throw error;
    }
  });

  return routes;
}
