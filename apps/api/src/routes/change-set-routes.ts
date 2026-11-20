import {
  ChangeSetSubpath,
  HttpStatus,
  RecordStatus,
  changeSetListSchema,
  undoChangeSetResultSchema,
} from '@stamina/contracts';
import { Hono } from 'hono';
import { authenticate, requireUserId, type TokenVerifier } from '../auth/index.ts';
import { readChangeSets, undoChangeSet } from '../change-sets/index.ts';
import type { Db } from '../db/types.ts';
import { withUser } from '../db/with-user.ts';
import { ApiErrorCode } from '../enums/api-error-code.ts';
import type { AppEnv } from '../request-log.ts';
import { readAdaptationId } from './read-adaptation-id.ts';

/**
 * Change sets: `GET /change-sets` (the person's latest accepted changes to the Program, newest
 * first) and `POST /change-sets/{id}/undo` (`200` `Saved` with the Change set and the Program as it
 * now is, `422` `Rejected` with `session-started`, `changed` or `window-passed` and the Program to
 * show instead). A Change set that is not the signed-in user's, or whose id is not a UUID,
 * answers `404`. A repeated Undo is replay-safe: `recorded` is false and nothing changes. The
 * bodies describe the person's training plan: never logged.
 */
export function changeSetRoutes({
  db,
  auth,
  now,
}: {
  db: Db;
  auth: TokenVerifier;
  now: () => Date;
}) {
  const routes = new Hono<AppEnv>();

  routes.get('/', authenticate(auth), async (c) => {
    const userId = requireUserId(c);
    const changeSets = await withUser(db, userId, (tx) => readChangeSets(tx, userId));
    return c.json(changeSetListSchema.parse({ changeSets }));
  });

  routes.post(`/:id/${ChangeSetSubpath.Undo}`, authenticate(auth), async (c) => {
    // The id is a UUID like an Adaptation's, so the same reader applies.
    const { id, notFound } = readAdaptationId(c);
    if (notFound !== null) return notFound;

    const result = await undoChangeSet(db, requireUserId(c), id, now());
    if (result === null) return c.json({ error: ApiErrorCode.NotFound }, HttpStatus.NotFound);
    return c.json(
      undoChangeSetResultSchema.parse(result),
      result.status === RecordStatus.Saved ? HttpStatus.Ok : HttpStatus.UnprocessableEntity,
    );
  });

  return routes;
}
