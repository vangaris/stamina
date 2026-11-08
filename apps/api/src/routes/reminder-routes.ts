import {
  HttpStatus,
  ReminderSubpath,
  pushSubscriptionSchema,
  reminderSettingsSchema,
  reminderStateSchema,
} from '@stamina/contracts';
import { Hono } from 'hono';
import { authenticate, requireUserId, type TokenVerifier } from '../auth/index.ts';
import type { Db } from '../db/types.ts';
import { ApiErrorCode } from '../enums/api-error-code.ts';
import {
  readReminders,
  removePushSubscription,
  savePushSubscription,
  saveReminders,
} from '../reminders/index.ts';
import type { AppEnv } from '../request-log.ts';

/**
 * The daily Check-in reminder: `GET /reminders` and `PUT /reminders` (the settings: on or off, a
 * quarter-hour time, the time zone, an optional email address) and `PUT` / `DELETE
 * /reminders/push-subscription` (this device). Every answer is the `ReminderState`; the push keys
 * never leave the server. Saving only stores: the scheduled sender does the sending. The email is
 * kept as the client sent it, unverified. An invalid body is a `400` and is never echoed.
 * `vapidPublicKey` is what the state offers a browser to subscribe with (`null`: push is off).
 */
export function reminderRoutes({
  db,
  auth,
  vapidPublicKey,
}: {
  db: Db;
  auth: TokenVerifier;
  vapidPublicKey: string | null;
}) {
  const routes = new Hono<AppEnv>();

  routes.get('/', authenticate(auth), async (c) => {
    const state = await readReminders(db, requireUserId(c), vapidPublicKey);
    return c.json(reminderStateSchema.parse(state));
  });

  routes.put('/', authenticate(auth), async (c) => {
    const body = reminderSettingsSchema.safeParse(await c.req.json().catch(() => undefined));
    if (!body.success) {
      return c.json({ error: ApiErrorCode.InvalidRequest }, HttpStatus.BadRequest);
    }
    const state = await saveReminders(db, requireUserId(c), body.data, vapidPublicKey);
    return c.json(reminderStateSchema.parse(state));
  });

  routes.put(`/${ReminderSubpath.PushSubscription}`, authenticate(auth), async (c) => {
    const body = pushSubscriptionSchema.safeParse(await c.req.json().catch(() => undefined));
    if (!body.success) {
      return c.json({ error: ApiErrorCode.InvalidRequest }, HttpStatus.BadRequest);
    }
    const state = await savePushSubscription(db, requireUserId(c), body.data, vapidPublicKey);
    return c.json(reminderStateSchema.parse(state));
  });

  routes.delete(`/${ReminderSubpath.PushSubscription}`, authenticate(auth), async (c) => {
    const state = await removePushSubscription(db, requireUserId(c), vapidPublicKey);
    return c.json(reminderStateSchema.parse(state));
  });

  return routes;
}
