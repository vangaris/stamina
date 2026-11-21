import { HttpStatus, trainingStyleSchema } from '@stamina/contracts';
import { Hono } from 'hono';
import { authenticate, requireUserId, type TokenVerifier } from '../auth/index.ts';
import type { Db } from '../db/types.ts';
import { ApiErrorCode } from '../enums/api-error-code.ts';
import type { AppEnv } from '../request-log.ts';
import { NoProfileError, readTrainingStyle, saveTrainingStyle } from '../training-style/index.ts';

/**
 * How the person likes to train: `GET /training-style` reads it and `PUT /training-style`
 * replaces it (`{ style }`, a `TrainingStyle` or `null`). A body that does not fit is a `400`
 * and never echoed; without a profile `PUT` is a `404`. A style only shapes plans made after it.
 */
export function trainingStyleRoutes({ db, auth }: { db: Db; auth: TokenVerifier }) {
  const routes = new Hono<AppEnv>();

  routes.get('/', authenticate(auth), async (c) => {
    return c.json(trainingStyleSchema.parse(await readTrainingStyle(db, requireUserId(c))));
  });

  routes.put('/', authenticate(auth), async (c) => {
    const body = trainingStyleSchema.safeParse(await c.req.json().catch(() => undefined));
    if (!body.success) {
      return c.json({ error: ApiErrorCode.InvalidRequest }, HttpStatus.BadRequest);
    }
    try {
      return c.json(
        trainingStyleSchema.parse(await saveTrainingStyle(db, requireUserId(c), body.data)),
      );
    } catch (error) {
      if (error instanceof NoProfileError) {
        return c.json({ error: ApiErrorCode.NotFound }, HttpStatus.NotFound);
      }
      throw error;
    }
  });

  return routes;
}
