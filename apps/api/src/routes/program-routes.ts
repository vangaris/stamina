import {
  HttpStatus,
  RecordStatus,
  createProgramResultSchema,
  programResponseSchema,
  topUpProgramResponseSchema,
} from '@stamina/contracts';
import { Hono } from 'hono';
import { authenticate, requireUserId, type TokenVerifier } from '../auth/index.ts';
import type { AiGateway } from '../ai/index.ts';
import type { Db } from '../db/types.ts';
import { lockUser } from '../db/lock-user.ts';
import { withUser } from '../db/with-user.ts';
import { createProgram, generateAhead, readProgram } from '../program/index.ts';
import type { AppEnv } from '../request-log.ts';

/**
 * `GET /program` (the signed-in user's week, or `null` before there is one) and `POST /program`
 * (creates it once, `200` with the week, or `422` with the reason; a repeat returns the stored
 * week). The body is empty: every input comes from the person's saved profile and Screening.
 */
export function programRoutes({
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

  routes.get('/', authenticate(auth), async (c) => {
    const userId = requireUserId(c);
    const program = await withUser(db, userId, (tx) =>
      readProgram(tx, userId, now().toISOString().slice(0, 10)),
    );
    return c.json(programResponseSchema.parse({ program }));
  });

  /** Keeps the stored weeks four deep; a no-op when enough are stored. Never runs inside a GET. */
  routes.post('/top-up', authenticate(auth), async (c) => {
    const userId = requireUserId(c);
    const weeksMade = await withUser(db, userId, async (tx) => {
      await lockUser(tx, userId);
      return generateAhead(tx, userId, now());
    });
    return c.json(topUpProgramResponseSchema.parse({ weeksMade }));
  });

  routes.post('/', authenticate(auth), async (c) => {
    const result = createProgramResultSchema.parse(
      await createProgram(db, ai, requireUserId(c), now),
    );
    return c.json(
      result,
      result.status === RecordStatus.Saved ? HttpStatus.Ok : HttpStatus.UnprocessableEntity,
    );
  });

  return routes;
}
