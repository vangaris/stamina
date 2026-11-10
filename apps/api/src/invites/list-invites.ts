import type { InvitesResponse } from '@stamina/contracts';
import { INVITES_PER_ACTIVE_USER } from '@stamina/domain';
import { sql } from 'drizzle-orm';
import { lockUser } from '../db/lock-user.ts';
import { invite } from '../db/schema.ts';
import type { Db, UserTx } from '../db/types.ts';
import { withUser } from '../db/with-user.ts';
import { MAX_INVITE_CODE_ATTEMPTS } from './config.ts';
import { generateInviteCode } from './generate-invite-code.ts';
import { isActivePerson } from './is-active-person.ts';
import { readIssuedInvites } from './read-issued-invites.ts';

/**
 * Inserts one new code issued by the person; a code that collides with an existing one is
 * generated again. Raw SQL on purpose: the app role may insert only `code` and `issuer`, and
 * Drizzle's insert names every column (as `default`), which Postgres refuses.
 */
async function issueOne(tx: UserTx, userId: string): Promise<void> {
  for (let attempt = 0; attempt < MAX_INVITE_CODE_ATTEMPTS; attempt += 1) {
    const result = await tx.execute(
      sql`insert into ${invite} (${sql.identifier(invite.code.name)}, ${sql.identifier(invite.issuer.name)})
        values (${generateInviteCode()}, ${userId})
        on conflict do nothing
        returning ${sql.identifier(invite.code.name)}`,
    );
    if ((result as unknown as { rows: unknown[] }).rows.length === 1) return;
  }
  throw new Error('No free invite code was found.');
}

/**
 * The person's own invite codes, oldest first, each with whether it was used (never by whom). An
 * active person (`isActivePerson`) is topped up to `INVITES_PER_ACTIVE_USER` on read; the cap
 * counts every code they ever issued, so using one does not buy another. Runs under `lockUser`,
 * so two tabs reading at once cannot issue more than the cap. Someone not active yet is
 * `{ eligible: false }` and nothing is issued.
 */
export async function listInvites(db: Db, userId: string): Promise<InvitesResponse> {
  return withUser(db, userId, async (tx) => {
    await lockUser(tx, userId);
    if (!(await isActivePerson(tx, userId))) return { eligible: false };

    let issued = await readIssuedInvites(tx, userId);
    const missing = INVITES_PER_ACTIVE_USER - issued.length;
    for (let made = 0; made < missing; made += 1) await issueOne(tx, userId);
    if (missing > 0) issued = await readIssuedInvites(tx, userId);

    return {
      eligible: true,
      invites: issued.map(({ code, redeemed }) => ({ code, redeemed })),
    };
  });
}
