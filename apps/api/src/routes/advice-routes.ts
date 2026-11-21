import { HttpStatus, adviceRequestSchema, adviceResultSchema } from '@stamina/contracts';
import { Hono } from 'hono';
import { advise } from '../advice/index.ts';
import type { AiGateway } from '../ai/index.ts';
import { authenticate, requireUserId, type TokenVerifier } from '../auth/index.ts';
import type { Db } from '../db/types.ts';
import { ApiErrorCode } from '../enums/api-error-code.ts';
import type { AppEnv } from '../request-log.ts';

/**
 * `POST /advice`: one ready-made question about one item of the plan (`{ topic, question }`, ids
 * only; see `adviceRequestSchema`). Always `200` with text, or with why there is none (no AI
 * switched on, the person's calls used, or no usable answer). `400` for a body that does not fit,
 * a question the topic does not offer, or an id that does not exist (a Session that is not the
 * person's included); `404` before a profile exists. Bodies and answers are health data: never
 * logged, never stored, and an invalid request is never echoed.
 */
export function adviceRoutes({
  db,
  ai,
  auth,
  now,
}: {
  db: Db;
  ai: AiGateway;
  auth: TokenVerifier;
  now: () => Date;
}) {
  const routes = new Hono<AppEnv>();

  routes.post('/', authenticate(auth), async (c) => {
    const body = adviceRequestSchema.safeParse(await c.req.json().catch(() => undefined));
    if (!body.success) {
      return c.json({ error: ApiErrorCode.InvalidRequest }, HttpStatus.BadRequest);
    }
    const result = await advise(db, ai, requireUserId(c), body.data, now());
    if (result === null)
      return c.json({ error: ApiErrorCode.InvalidRequest }, HttpStatus.BadRequest);
    return c.json(adviceResultSchema.parse(result));
  });

  return routes;
}
