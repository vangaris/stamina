import {
  ActivitySubpath,
  acceptEventPrepResultSchema,
  eventPrepDraftSchema,
  addEventResultSchema,
  addEventSchema,
  cancelEventResultSchema,
  HttpStatus,
  RecordStatus,
  logActivityResultSchema,
  logActivitySchema,
  weekLoadSchema,
} from '@stamina/contracts';
import { Hono } from 'hono';
import { acceptEventPrep, readEventPrep } from '../event-prep/index.ts';
import { z } from 'zod';
import { authenticate, requireUserId, type TokenVerifier } from '../auth/index.ts';
import type { Db } from '../db/types.ts';
import { withUser } from '../db/with-user.ts';
import { ApiErrorCode } from '../enums/api-error-code.ts';
import type { AppEnv } from '../request-log.ts';
import {
  ActivityIdTakenError,
  addEvent,
  cancelEvent,
  logActivity,
  readWeekLoad,
} from '../activities/index.ts';

/**
 * Activities: `GET /activities/{id}/prep` drafts the reshape of the weeks toward a planned tournament
 * (nothing stored) and `POST` accepts it as one Change set (`200`, or `422` with why not; `404` for
 * anything that is not the person's own tournament, and for both while `eventPrepReviewed` is off); `POST /activities/events` plans an Event ahead (`200` `Saved` with the suggestion it
 * raised, `422` for a day out of range) and `POST /activities/{id}/cancel` takes it off the calendar
 * (`404` for anything that is not the person's own Event); `POST /activities` (one "I played": `200` `Saved`, `422` `Rejected` for a day out of
 * range, `409` when the id belongs to someone else) and `GET /activities/week` (the week that
 * holds today with its Load, average and planned Activities). A repeated id is replay-safe, so a
 * client may resend until it hears back. Bodies are health-adjacent: never logged, and an invalid
 * body is never echoed.
 */
export function activityRoutes({
  db,
  auth,
  now,
  eventPrepReviewed,
}: {
  db: Db;
  auth: TokenVerifier;
  now: () => Date;
  eventPrepReviewed: boolean;
}) {
  const routes = new Hono<AppEnv>();

  routes.post('/', authenticate(auth), async (c) => {
    const body = logActivitySchema.safeParse(await c.req.json().catch(() => undefined));
    if (!body.success) {
      return c.json({ error: ApiErrorCode.InvalidRequest }, HttpStatus.BadRequest);
    }

    try {
      const result = await logActivity(db, requireUserId(c), body.data, now());
      return c.json(
        logActivityResultSchema.parse(result),
        result.status === RecordStatus.Saved ? HttpStatus.Ok : HttpStatus.UnprocessableEntity,
      );
    } catch (error) {
      if (error instanceof ActivityIdTakenError) {
        return c.json({ error: ApiErrorCode.IdTaken }, HttpStatus.Conflict);
      }
      throw error;
    }
  });

  routes.post(`/${ActivitySubpath.Events}`, authenticate(auth), async (c) => {
    const body = addEventSchema.safeParse(await c.req.json().catch(() => undefined));
    if (!body.success) {
      return c.json({ error: ApiErrorCode.InvalidRequest }, HttpStatus.BadRequest);
    }

    try {
      const result = await addEvent(db, requireUserId(c), body.data, now());
      return c.json(
        addEventResultSchema.parse(result),
        result.status === RecordStatus.Saved ? HttpStatus.Ok : HttpStatus.UnprocessableEntity,
      );
    } catch (error) {
      if (error instanceof ActivityIdTakenError) {
        return c.json({ error: ApiErrorCode.IdTaken }, HttpStatus.Conflict);
      }
      throw error;
    }
  });

  routes.post(`/:id/${ActivitySubpath.Cancel}`, authenticate(auth), async (c) => {
    const id = z.uuid().safeParse(c.req.param('id'));
    if (!id.success) return c.json({ error: ApiErrorCode.NotFound }, HttpStatus.NotFound);

    const result = await cancelEvent(db, requireUserId(c), id.data);
    if (result === null) return c.json({ error: ApiErrorCode.NotFound }, HttpStatus.NotFound);
    return c.json(cancelEventResultSchema.parse(result));
  });

  routes.get(`/:id/${ActivitySubpath.Prep}`, authenticate(auth), async (c) => {
    const id = z.uuid().safeParse(c.req.param('id'));
    if (!eventPrepReviewed || !id.success) {
      return c.json({ error: ApiErrorCode.NotFound }, HttpStatus.NotFound);
    }

    const draft = await readEventPrep(db, requireUserId(c), id.data, now());
    if (draft === null) return c.json({ error: ApiErrorCode.NotFound }, HttpStatus.NotFound);
    return c.json(eventPrepDraftSchema.parse(draft));
  });

  routes.post(`/:id/${ActivitySubpath.Prep}`, authenticate(auth), async (c) => {
    const id = z.uuid().safeParse(c.req.param('id'));
    if (!eventPrepReviewed || !id.success) {
      return c.json({ error: ApiErrorCode.NotFound }, HttpStatus.NotFound);
    }

    const result = await acceptEventPrep(db, requireUserId(c), id.data, now());
    if (result === null) return c.json({ error: ApiErrorCode.NotFound }, HttpStatus.NotFound);
    return c.json(
      acceptEventPrepResultSchema.parse(result),
      result.status === RecordStatus.Saved ? HttpStatus.Ok : HttpStatus.UnprocessableEntity,
    );
  });

  routes.get(`/${ActivitySubpath.Week}`, authenticate(auth), async (c) => {
    const userId = requireUserId(c);
    const week = await withUser(db, userId, (tx) => readWeekLoad(tx, userId, now()));
    return c.json(weekLoadSchema.parse(week));
  });

  return routes;
}
