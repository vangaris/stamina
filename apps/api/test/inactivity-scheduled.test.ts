import { MS_PER_DAY } from '@stamina/domain';
import { sql } from 'drizzle-orm';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { composeApi } from '../src/compose.ts';
import { loadConfig } from '../src/config.ts';
import { createPgDb } from '../src/db/pg-client.ts';
import { appUser, reminder } from '../src/db/schema.ts';
import type { DbHandle, OpenDb } from '../src/db/types.ts';
import { INACTIVITY_SWEEP_EVENT } from '../src/inactivity/index.ts';
import { FIXTURE_LIBRARY_DIR } from './support/exercise-library-dir.ts';
import { createScratchDatabase, type ScratchDatabase } from './support/scratch-database.ts';
import { TEST_ISSUER } from './support/test-auth.ts';
import { TEST_ENCRYPTION_KEY } from './support/test-encryption-key.ts';

const WEB_ORIGIN = 'https://stamina-web.pages.dev';
/** A Sunday, 09:00 in Athens. */
const DUE = new Date('2026-11-08T07:00:00Z');
const INACTIVE_SINCE = new Date('2024-12-01T00:00:00Z');

describe('the scheduled entry point runs the inactivity sweep next to the reminders', () => {
  let scratch: ScratchDatabase;
  let real: DbHandle;
  let env: Record<string, string>;
  const realFetch = globalThis.fetch;
  const brevoMails: { to: string; subject: string }[] = [];
  const logLines: string[] = [];
  const openDb: OpenDb = () => ({ db: real.db, close: async () => {} });
  const run = (at: Date) => composeApi(loadConfig(env), openDb).runScheduled(at);

  beforeAll(async () => {
    scratch = await createScratchDatabase(FIXTURE_LIBRARY_DIR);
    real = createPgDb(scratch.url);
    env = {
      DATABASE_URL: 'postgres://unused/db',
      NEON_AUTH_BASE_URL: `${TEST_ISSUER}/auth`,
      SCREENING_ENCRYPTION_KEY: TEST_ENCRYPTION_KEY,
      CORS_ORIGINS: WEB_ORIGIN,
      BREVO_API_KEY: 'xkeysib-secret-key-123',
      SENDER_EMAIL: 'hello@example.eu',
    };
    await real.db.execute(sql`create schema neon_auth`);
    await real.db.execute(
      sql`create table neon_auth."user" (id uuid primary key, email text not null)`,
    );
    vi.stubGlobal('fetch', async (input: string | URL | Request, init?: RequestInit) => {
      const url = new URL(input instanceof Request ? input.url : input);
      if (url.hostname !== 'api.brevo.com') return realFetch(input, init);
      const body = JSON.parse(init?.body as string) as {
        to: { email: string }[];
        subject: string;
      };
      brevoMails.push({ to: body.to[0]!.email, subject: body.subject });
      return new Response(null, { status: 201 });
    });
    vi.spyOn(console, 'log').mockImplementation((line: string) => {
      logLines.push(line);
    });
  });
  afterEach(() => {
    brevoMails.length = 0;
    logLines.length = 0;
  });
  afterAll(async () => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    await real.close();
    await scratch.drop();
  });

  /** An account last active at `INACTIVE_SINCE`, with a sign-in address. */
  async function inactiveAccount() {
    const userId = crypto.randomUUID();
    const email = `${userId}@example.com`;
    await real.db.insert(appUser).values({ id: userId, lastActiveAt: INACTIVE_SINCE });
    await real.db.execute(
      sql`insert into neon_auth."user" (id, email) values (${userId}, ${email})`,
    );
    return { userId, email };
  }
  const accountRows = (userId: string) =>
    real.db
      .select()
      .from(appUser)
      .where(sql`${appUser.id} = ${userId}`);
  const sweepLine = () =>
    logLines
      .map((line) => JSON.parse(line) as Record<string, unknown>)
      .find((l) => l.event === INACTIVITY_SWEEP_EVENT);

  it('warns, then deletes after the window, logging counts only', async () => {
    const { userId, email } = await inactiveAccount();

    await run(DUE);

    expect(brevoMails.filter((mail) => mail.to === email)).toHaveLength(1);
    expect((await accountRows(userId))[0]?.inactivityWarnedAt).toEqual(DUE);
    expect(sweepLine()).toMatchObject({
      event: INACTIVITY_SWEEP_EVENT,
      warned: expect.any(Number),
    });
    expect(logLines.join('\n')).not.toContain(email);

    await run(new Date(DUE.getTime() + 30 * MS_PER_DAY));

    expect(await accountRows(userId)).toEqual([]);
    expect(sweepLine()).toMatchObject({ deleted: expect.any(Number) });
  });

  it('still sends the reminders when the sweep fails', async () => {
    await inactiveAccount();
    const reminderUser = crypto.randomUUID();
    await real.db.insert(appUser).values({ id: reminderUser });
    await real.db.insert(reminder).values({
      userId: reminderUser,
      enabled: true,
      localTime: '09:00',
      timeZone: 'Europe/Athens',
      email: 'reminder-person@example.com',
    });
    // The sweep reads the address column; take it away.
    await real.db.execute(sql`alter table neon_auth."user" rename column email to mail`);
    try {
      const result = await run(DUE);

      expect(result.sentEmail).toBeGreaterThanOrEqual(1);
      expect(brevoMails.map((mail) => mail.to)).toContain('reminder-person@example.com');
      expect(sweepLine()).toBeUndefined();
    } finally {
      await real.db.execute(sql`alter table neon_auth."user" rename column mail to email`);
    }
  });

  it('still runs the sweep when the reminder run fails', async () => {
    const { userId, email } = await inactiveAccount();
    await real.db.execute(sql`alter table reminder rename to reminder_off`);
    try {
      await expect(run(DUE)).rejects.toThrow();

      expect((await accountRows(userId))[0]?.inactivityWarnedAt).toEqual(DUE);
      expect(brevoMails.map((mail) => mail.to)).toContain(email);
    } finally {
      await real.db.execute(sql`alter table reminder_off rename to reminder`);
    }
  });
});
