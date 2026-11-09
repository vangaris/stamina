import { sql } from 'drizzle-orm';
import type { Db } from '../db/types.ts';
import { NEON_AUTH_USER_TABLE } from './config.ts';
import type { AccountEmailSource } from './types.ts';

/** Both drivers (`pg` and Neon serverless) answer `execute` with `{ rows }`; `Db` leaves it untyped. */
const rowsOf = <Row>(result: unknown): Row[] => (result as { rows: Row[] }).rows;

/**
 * The sign-in addresses, read from Neon Auth's `neon_auth."user"` table (`id` is the JWT `sub`,
 * `email` the address). Runs on the owner connection, which may read that schema. Without the
 * schema (local Postgres has none) every account simply has no address: a missing table is the
 * only thing treated that way, any other failure still throws.
 */
export function createNeonAuthEmailSource(db: Db): AccountEmailSource {
  return {
    async emailsOf(userIds) {
      if (userIds.length === 0) return new Map();
      const [table] = rowsOf<{ present: boolean }>(
        await db.execute(sql`select to_regclass(${NEON_AUTH_USER_TABLE}) is not null as present`),
      );
      if (table?.present !== true) return new Map();

      const ids = sql.join(
        userIds.map((id) => sql`${id}`),
        sql`, `,
      );
      const found = rowsOf<{ id: string; email: string | null }>(
        await db.execute(
          sql`select id::text as id, email from ${sql.raw(NEON_AUTH_USER_TABLE)} where id in (${ids})`,
        ),
      );
      return new Map(
        found.flatMap(({ id, email }) => (email ? [[id, email] as [string, string]] : [])),
      );
    },
  };
}
