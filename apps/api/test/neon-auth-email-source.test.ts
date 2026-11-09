import { sql } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createPgDb } from '../src/db/pg-client.ts';
import type { DbHandle } from '../src/db/types.ts';
import { createNeonAuthEmailSource } from '../src/inactivity/index.ts';
import { createEmptyDatabase, type ScratchDatabase } from './support/scratch-database.ts';

describe('the Neon Auth address source', () => {
  let scratch: ScratchDatabase;
  let handle: DbHandle;
  beforeAll(async () => {
    scratch = await createEmptyDatabase();
    handle = createPgDb(scratch.url);
  });
  afterAll(async () => {
    await handle.close();
    await scratch.drop();
  });

  it('finds no address without the neon_auth schema (local Postgres has none), and does not throw', async () => {
    const source = createNeonAuthEmailSource(handle.db);

    expect(await source.emailsOf([crypto.randomUUID()])).toEqual(new Map());
  });

  it('reads the address of each account by its ID, and leaves out unknown accounts', async () => {
    const [known, other, unknown] = [crypto.randomUUID(), crypto.randomUUID(), crypto.randomUUID()];
    await handle.db.execute(sql`create schema neon_auth`);
    await handle.db.execute(
      sql`create table neon_auth."user" (id uuid primary key, email text not null)`,
    );
    await handle.db.execute(
      sql`insert into neon_auth."user" (id, email) values (${known}, 'known@example.com'), (${other}, 'other@example.com')`,
    );
    const source = createNeonAuthEmailSource(handle.db);

    expect(await source.emailsOf([known, unknown])).toEqual(
      new Map([[known, 'known@example.com']]),
    );
    expect(await source.emailsOf([])).toEqual(new Map());
  });
});
