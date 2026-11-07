import {
  AnotherIdeaStatus,
  HttpStatus,
  NutritionSubpath,
  anotherIdeaResultSchema,
  anotherIdeaSchema,
  SaveNutritionSetupStatus,
  nutritionSetupSchema,
  nutritionStateSchema,
  saveNutritionSetupResultSchema,
} from '@stamina/contracts';
import { MAX_ACTIVITY_FUTURE_DAYS, daysBetween } from '@stamina/domain';
import { Hono } from 'hono';
import { z } from 'zod';
import type { AiGateway } from '../ai/index.ts';
import { authenticate, requireUserId, type TokenVerifier } from '../auth/index.ts';
import type { Db } from '../db/types.ts';
import { ApiErrorCode } from '../enums/api-error-code.ts';
import { anotherIdea, readNutritionWithIdeas, saveNutritionSetup } from '../nutrition/index.ts';
import type { AppEnv } from '../request-log.ts';

const querySchema = z.object({ date: z.iso.date() });

/**
 * Meals: `GET /nutrition?date=YYYY-MM-DD` (what Meals shows for the person's calendar day:
 * `locked`, `off` or `ready` with the day's targets and water so far; a day more than
 * `MAX_ACTIVITY_FUTURE_DAYS` ahead of today (UTC) is a `400`) and `PUT /nutrition/setup` (the
 * Unlock Meals setup: `200` `Saved` with Meals for today, `422` `Rejected` when Nutrition is
 * off or a body direction is sent without a body-composition Goal, `404` before a profile
 * exists) and `POST /nutrition/another-idea` (another idea for one slot: `200` with the slot, `422`
 * with why not (nutrition off, locked, or the slot has a meal logged), `400` for a slot the day
 * does not have or a date other than yesterday, today or tomorrow (UTC)). `GET` makes the day's
 * AI meal ideas on the first open (and when the day type or the food setup changed) for those
 * three dates only, one generation however many opens are simultaneous; every answer is the
 * rules' templates wherever the AI is unavailable, capped, switched off or fails, or the date is
 * any other. Bodies and answers are health data: never logged, and an invalid request is never
 * echoed.
 */
export function nutritionRoutes({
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
    const query = querySchema.safeParse(c.req.query());
    const today = now().toISOString().slice(0, 10);
    if (!query.success || daysBetween(today, query.data.date) > MAX_ACTIVITY_FUTURE_DAYS) {
      return c.json({ error: ApiErrorCode.InvalidRequest }, HttpStatus.BadRequest);
    }
    const state = await readNutritionWithIdeas(db, ai, requireUserId(c), query.data.date, now);
    return c.json(nutritionStateSchema.parse(state));
  });

  routes.post(`/${NutritionSubpath.AnotherIdea}`, authenticate(auth), async (c) => {
    const body = anotherIdeaSchema.safeParse(await c.req.json().catch(() => undefined));
    const today = now().toISOString().slice(0, 10);
    const date = body.success ? (body.data.date ?? today) : today;
    if (!body.success || daysBetween(today, date) > MAX_ACTIVITY_FUTURE_DAYS) {
      return c.json({ error: ApiErrorCode.InvalidRequest }, HttpStatus.BadRequest);
    }
    const result = await anotherIdea(
      db,
      ai,
      requireUserId(c),
      { date, slotIndex: body.data.slotIndex },
      now,
    );
    if (result === null)
      return c.json({ error: ApiErrorCode.InvalidRequest }, HttpStatus.BadRequest);
    return c.json(
      anotherIdeaResultSchema.parse(result),
      result.status === AnotherIdeaStatus.Ok ? HttpStatus.Ok : HttpStatus.UnprocessableEntity,
    );
  });

  routes.put(`/${NutritionSubpath.Setup}`, authenticate(auth), async (c) => {
    const body = nutritionSetupSchema.safeParse(await c.req.json().catch(() => undefined));
    if (!body.success) {
      return c.json({ error: ApiErrorCode.InvalidRequest }, HttpStatus.BadRequest);
    }
    const result = await saveNutritionSetup(db, requireUserId(c), body.data, now());
    if (result === null) return c.json({ error: ApiErrorCode.NotFound }, HttpStatus.NotFound);
    return c.json(
      saveNutritionSetupResultSchema.parse(result),
      result.status === SaveNutritionSetupStatus.Saved
        ? HttpStatus.Ok
        : HttpStatus.UnprocessableEntity,
    );
  });

  return routes;
}
