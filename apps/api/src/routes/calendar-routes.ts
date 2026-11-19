import { HttpStatus, calendarQuerySchema, calendarSchema } from '@stamina/contracts';
import { CALENDAR_MAX_DAYS, daysBetween } from '@stamina/domain';
import { Hono } from 'hono';
import { authenticate, requireUserId, type TokenVerifier } from '../auth/index.ts';
import { readCalendar } from '../calendar/index.ts';
import type { Db } from '../db/types.ts';
import { withUser } from '../db/with-user.ts';
import { ApiErrorCode } from '../enums/api-error-code.ts';
import type { AppEnv } from '../request-log.ts';

/**
 * `GET /calendar?from=YYYY-MM-DD&to=YYYY-MM-DD`: one cell per day, both days included, oldest first
 * (`readCalendar`). A missing or malformed day, or a `from` after `to`, is `400 invalid_request`; a
 * range of more than `CALENDAR_MAX_DAYS` days is `400 calendar_range_too_large`. The log line
 * carries the route pattern only, never the days asked for.
 */
export function calendarRoutes({ db, auth }: { db: Db; auth: TokenVerifier }) {
  const routes = new Hono<AppEnv>();

  routes.get('/', authenticate(auth), async (c) => {
    const query = calendarQuerySchema.safeParse(c.req.query());
    if (!query.success || query.data.from > query.data.to) {
      return c.json({ error: ApiErrorCode.InvalidRequest }, HttpStatus.BadRequest);
    }
    const { from, to } = query.data;
    if (daysBetween(from, to) + 1 > CALENDAR_MAX_DAYS) {
      return c.json({ error: ApiErrorCode.CalendarRangeTooLarge }, HttpStatus.BadRequest);
    }
    const userId = requireUserId(c);
    const calendar = await withUser(db, userId, (tx) => readCalendar(tx, userId, from, to));
    return c.json(calendarSchema.parse(calendar));
  });

  return routes;
}
