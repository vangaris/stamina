import { HttpStatus, equipmentSchema } from '@stamina/contracts';
import { Hono } from 'hono';
import { authenticate, requireUserId, type TokenVerifier } from '../auth/index.ts';
import type { Db } from '../db/types.ts';
import { ApiErrorCode } from '../enums/api-error-code.ts';
import type { AppEnv } from '../request-log.ts';
import { readEquipment, saveEquipment } from '../equipment/index.ts';
import { NoProfileError } from '../training-style/index.ts';

/**
 * The equipment the person has: `GET /equipment` reads it and `PUT /equipment` replaces it
 * (`{ equipment }`, no repeats, an empty list for "not said"). A body that does not fit is a `400`
 * and never echoed; without a profile `PUT` is a `404`. Only plans made after it use it.
 */
export function equipmentRoutes({ db, auth }: { db: Db; auth: TokenVerifier }) {
  const routes = new Hono<AppEnv>();

  routes.get('/', authenticate(auth), async (c) => {
    return c.json(equipmentSchema.parse(await readEquipment(db, requireUserId(c))));
  });

  routes.put('/', authenticate(auth), async (c) => {
    const body = equipmentSchema.safeParse(await c.req.json().catch(() => undefined));
    if (!body.success) {
      return c.json({ error: ApiErrorCode.InvalidRequest }, HttpStatus.BadRequest);
    }
    try {
      return c.json(equipmentSchema.parse(await saveEquipment(db, requireUserId(c), body.data)));
    } catch (error) {
      if (error instanceof NoProfileError) {
        return c.json({ error: ApiErrorCode.NotFound }, HttpStatus.NotFound);
      }
      throw error;
    }
  });

  return routes;
}
