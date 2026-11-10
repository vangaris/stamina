import {
  FeedbackSubpath,
  HttpStatus,
  answerWeek4Schema,
  feedbackPromptSchema,
  recordFeedbackResultSchema,
  submitFeedbackSchema,
} from '@stamina/contracts';
import { Hono } from 'hono';
import { authenticate, requireUserId, type TokenVerifier } from '../auth/index.ts';
import type { Db } from '../db/types.ts';
import { ApiErrorCode } from '../enums/api-error-code.ts';
import {
  FeedbackIdTakenError,
  Week4AlreadyAnsweredError,
  Week4ClosedError,
  answerWeek4,
  isWeek4PromptDue,
  submitFeedback,
} from '../feedback/index.ts';
import type { AppEnv } from '../request-log.ts';

/**
 * Feedback: `POST /feedback` (a note; `200` `Saved`, `409` when the id belongs to someone else),
 * `GET /feedback/prompt` (`{ due }`: is the week-4 prompt due) and `POST /feedback/week4` (the one
 * answer: `409` when answered already or the id is someone else's, `400 outside_window` outside
 * the person's days 22 to 28). A repeated id is replay-safe. Bodies are what the person wrote:
 * never logged, and an invalid body is never echoed.
 */
export function feedbackRoutes({
  db,
  auth,
  now,
}: {
  db: Db;
  auth: TokenVerifier;
  now: () => Date;
}) {
  const routes = new Hono<AppEnv>();

  routes.post('/', authenticate(auth), async (c) => {
    const body = submitFeedbackSchema.safeParse(await c.req.json().catch(() => undefined));
    if (!body.success) {
      return c.json({ error: ApiErrorCode.InvalidRequest }, HttpStatus.BadRequest);
    }
    try {
      const result = await submitFeedback(db, requireUserId(c), body.data);
      return c.json(recordFeedbackResultSchema.parse(result));
    } catch (error) {
      if (error instanceof FeedbackIdTakenError) {
        return c.json({ error: ApiErrorCode.IdTaken }, HttpStatus.Conflict);
      }
      throw error;
    }
  });

  routes.get(`/${FeedbackSubpath.Prompt}`, authenticate(auth), async (c) => {
    const due = await isWeek4PromptDue(db, requireUserId(c), now());
    return c.json(feedbackPromptSchema.parse({ due }));
  });

  routes.post(`/${FeedbackSubpath.Week4}`, authenticate(auth), async (c) => {
    const body = answerWeek4Schema.safeParse(await c.req.json().catch(() => undefined));
    if (!body.success) {
      return c.json({ error: ApiErrorCode.InvalidRequest }, HttpStatus.BadRequest);
    }
    try {
      const result = await answerWeek4(db, requireUserId(c), body.data, now());
      return c.json(recordFeedbackResultSchema.parse(result));
    } catch (error) {
      if (error instanceof Week4AlreadyAnsweredError) {
        return c.json({ error: ApiErrorCode.AlreadyAnswered }, HttpStatus.Conflict);
      }
      if (error instanceof FeedbackIdTakenError) {
        return c.json({ error: ApiErrorCode.IdTaken }, HttpStatus.Conflict);
      }
      if (error instanceof Week4ClosedError) {
        return c.json({ error: ApiErrorCode.OutsideWindow }, HttpStatus.BadRequest);
      }
      throw error;
    }
  });

  return routes;
}
