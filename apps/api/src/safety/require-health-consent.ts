import { HttpStatus } from '@stamina/contracts';
import { and, eq } from 'drizzle-orm';
import type { MiddlewareHandler } from 'hono';
import { requireUserId } from '../auth/index.ts';
import { appUser } from '../db/schema.ts';
import type { Db } from '../db/types.ts';
import { withUser } from '../db/with-user.ts';
import { ApiErrorCode } from '../enums/api-error-code.ts';
import type { AppEnv } from '../request-log.ts';
import { healthConsentWithdrawn } from './health-consent-withdrawn.ts';

/**
 * Stops a request with `403 consent_required` once the signed-in person has withdrawn the
 * health-data consent (and not granted it again); nothing behind it runs. Mounted on every route
 * that processes health data, after `authenticate`. Withdrawing is what stops the processing: the
 * data stays (it can still be exported and deleted) but is no longer read or written.
 *
 * It gates people who withdrew, not everyone without a consent row: someone who never consented
 * cannot get past Screening (which refuses without the consent) and has no health data to protect.
 */
export function requireHealthConsent(db: Db): MiddlewareHandler<AppEnv> {
  return async (c, next) => {
    const userId = requireUserId(c);
    const withdrawn = await withUser(db, userId, (tx) =>
      tx
        .select({ id: appUser.id })
        .from(appUser)
        .where(and(eq(appUser.id, userId), healthConsentWithdrawn(appUser.id))),
    );
    if (withdrawn.length > 0) {
      return c.json({ error: ApiErrorCode.ConsentRequired }, HttpStatus.Forbidden);
    }
    await next();
  };
}
