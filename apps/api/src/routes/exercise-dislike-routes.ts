import { HttpStatus, exerciseDislikesSchema } from '@stamina/contracts';
import { Hono } from 'hono';
import { authenticate, requireUserId, type TokenVerifier } from '../auth/index.ts';
import type { Db } from '../db/types.ts';
import { ApiErrorCode } from '../enums/api-error-code.ts';
import {
  UnknownExerciseError,
  readExerciseDislikes,
  saveExerciseDislikes,
} from '../exercise-dislikes/index.ts';
import type { AppEnv } from '../request-log.ts';

/**
 * The exercises the person does not want in their plan: `GET /exercise-dislikes` reads the list
 * and `PUT /exercise-dislikes` replaces it (`{ exerciseIds }`, at most `MAX_EXERCISE_DISLIKES`, no
 * repeats); every answer is the stored list, sorted. A body that does not fit, or an id that is
 * not in the library, is a `400` and is never echoed. A dislike only shapes plans made after it:
 * the engine ignores it when it would leave a Session unfillable, and a safety exclusion always wins.
 */
export function exerciseDislikeRoutes({ db, auth }: { db: Db; auth: TokenVerifier }) {
  const routes = new Hono<AppEnv>();

  routes.get('/', authenticate(auth), async (c) => {
    return c.json(exerciseDislikesSchema.parse(await readExerciseDislikes(db, requireUserId(c))));
  });

  routes.put('/', authenticate(auth), async (c) => {
    const body = exerciseDislikesSchema.safeParse(await c.req.json().catch(() => undefined));
    if (!body.success) {
      return c.json({ error: ApiErrorCode.InvalidRequest }, HttpStatus.BadRequest);
    }
    try {
      const saved = await saveExerciseDislikes(db, requireUserId(c), body.data);
      return c.json(exerciseDislikesSchema.parse(saved));
    } catch (error) {
      if (error instanceof UnknownExerciseError) {
        return c.json({ error: ApiErrorCode.InvalidRequest }, HttpStatus.BadRequest);
      }
      throw error;
    }
  });

  return routes;
}
