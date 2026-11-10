import type { ExportedInvite } from '@stamina/contracts';
import { asc, eq } from 'drizzle-orm';
import { invite } from '../db/schema.ts';
import type { UserTx } from '../db/types.ts';

/** The codes the person issued, oldest first, each with whether it was used (never by whom). Runs under `withUser`. */
export async function readIssuedInvites(tx: UserTx, userId: string): Promise<ExportedInvite[]> {
  const rows = await tx
    .select({ code: invite.code, redeemedAt: invite.redeemedAt, createdAt: invite.createdAt })
    .from(invite)
    .where(eq(invite.issuer, userId))
    .orderBy(asc(invite.createdAt), asc(invite.code));
  return rows.map((row) => ({
    code: row.code,
    redeemed: row.redeemedAt !== null,
    createdAt: row.createdAt.toISOString(),
  }));
}
