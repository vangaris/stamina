import {
  HttpStatus,
  InviteSubpath,
  inviteCheckRequestSchema,
  inviteCheckResponseSchema,
  invitesResponseSchema,
} from '@stamina/contracts';
import { Hono } from 'hono';
import { authenticate, requireUserId, type TokenVerifier } from '../auth/index.ts';
import type { Db } from '../db/types.ts';
import { ApiErrorCode } from '../enums/api-error-code.ts';
import { isInviteOpen } from '../invites/is-invite-open.ts';
import { listInvites } from '../invites/list-invites.ts';
import type { AppEnv } from '../request-log.ts';
import { requireHealthConsent } from '../safety/require-health-consent.ts';

/**
 * Invites. `GET /invites` (signed in): the person's own codes, topped up to the cap when they are
 * active, `{ eligible: false }` before that. Being active reads the person's health-data tables
 * (Sessions, Activities, Check-ins), so this route sits behind `requireHealthConsent` per method:
 * once the consent is withdrawn it answers `403 consent_required` and reads nothing. `POST /invites/check` (no sign-in): is this a code
 * someone can still use? Malformed, unknown and used codes all answer `{ valid: false }`; a body
 * that is not `{ code: string }` within the input length bound answers 400.
 */
export function inviteRoutes({ db, auth }: { db: Db; auth: TokenVerifier }) {
  const routes = new Hono<AppEnv>();

  routes.get('/', authenticate(auth), requireHealthConsent(db), async (c) =>
    c.json(invitesResponseSchema.parse(await listInvites(db, requireUserId(c)))),
  );

  routes.post(`/${InviteSubpath.Check}`, async (c) => {
    const body = inviteCheckRequestSchema.safeParse(await c.req.json().catch(() => undefined));
    if (!body.success) return c.json({ error: ApiErrorCode.InvalidRequest }, HttpStatus.BadRequest);
    return c.json(
      inviteCheckResponseSchema.parse({ valid: await isInviteOpen(db, body.data.code) }),
    );
  });

  return routes;
}
