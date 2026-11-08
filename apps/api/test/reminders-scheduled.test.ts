import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { composeApi, type BackgroundTasks } from '../src/compose.ts';
import { loadConfig } from '../src/config.ts';
import { createPgDb } from '../src/db/pg-client.ts';
import { appUser, reminder } from '../src/db/schema.ts';
import type { Db, DbHandle, OpenDb } from '../src/db/types.ts';
import { FIXTURE_LIBRARY_DIR } from './support/exercise-library-dir.ts';
import { createScratchDatabase, type ScratchDatabase } from './support/scratch-database.ts';
import { TEST_ISSUER } from './support/test-auth.ts';
import { TEST_ENCRYPTION_KEY } from './support/test-encryption-key.ts';
import {
  decryptPushPayload,
  generateBrowserSubscription,
  generateVapidKeys,
} from './support/web-push-fixtures.ts';

const WEB_ORIGIN = 'https://stamina-web.pages.dev';
const SUBJECT = 'mailto:ops@example.com';
const BREVO_KEY = 'xkeysib-secret-key-123';
const PUSH_HOST = 'fcm.googleapis.com';
const DUE = new Date('2026-11-08T07:00:00Z');

/** A database whose every query fails, like an unreachable one. */
const brokenDb = new Proxy(
  {},
  {
    get: () => () => {
      throw new Error('database unreachable');
    },
  },
) as Db;

describe('the scheduled entry point (composeApi().runScheduled, which the Worker calls)', () => {
  let scratch: ScratchDatabase;
  let real: DbHandle;
  let baseEnv: Record<string, string>;
  let reminderEnv: Record<string, string>;
  const realFetch = globalThis.fetch;
  const requests: { url: URL; init: RequestInit }[] = [];
  const logLines: string[] = [];

  beforeAll(async () => {
    scratch = await createScratchDatabase(FIXTURE_LIBRARY_DIR);
    real = createPgDb(scratch.url);
    const vapid = await generateVapidKeys();
    baseEnv = {
      DATABASE_URL: 'postgres://unused/db',
      NEON_AUTH_BASE_URL: `${TEST_ISSUER}/auth`,
      SCREENING_ENCRYPTION_KEY: TEST_ENCRYPTION_KEY,
      CORS_ORIGINS: WEB_ORIGIN,
    };
    reminderEnv = {
      ...baseEnv,
      VAPID_PUBLIC_KEY: vapid.publicKey,
      VAPID_PRIVATE_KEY: vapid.privateKey,
      VAPID_SUBJECT: SUBJECT,
      BREVO_API_KEY: BREVO_KEY,
      SENDER_EMAIL: 'hello@example.eu',
    };
    vi.stubGlobal('fetch', async (input: string | URL | Request, init?: RequestInit) => {
      const url = new URL(input instanceof Request ? input.url : input);
      if (url.hostname === PUSH_HOST || url.hostname === 'api.brevo.com') {
        requests.push({ url, init: init ?? {} });
        return new Response(null, { status: 201 });
      }
      return realFetch(input, init);
    });
    vi.spyOn(console, 'log').mockImplementation((line: string) => {
      logLines.push(line);
    });
  });
  beforeEach(async () => {
    await real.db.delete(reminder);
  });
  afterEach(() => {
    requests.length = 0;
    logLines.length = 0;
  });
  afterAll(async () => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    await real.close();
    await scratch.drop();
  });

  /** A person with an Athens 09:00 reminder; `overrides` add a device or an address. */
  async function insertReminder(overrides: Partial<typeof reminder.$inferInsert> = {}) {
    const userId = crypto.randomUUID();
    await real.db.insert(appUser).values({ id: userId });
    await real.db.insert(reminder).values({
      userId,
      enabled: true,
      localTime: '09:00',
      timeZone: 'Europe/Athens',
      ...overrides,
    });
    return userId;
  }

  /** Opens `db` per call and counts the handles opened and closed. */
  function countingOpenDb(db: Db = real.db) {
    const counts = { opened: 0, closed: 0 };
    const openDb: OpenDb = () => {
      counts.opened += 1;
      return {
        db,
        close: async () => {
          counts.closed += 1;
        },
      };
    };
    return { counts, openDb };
  }

  it('sends the reminders due at the scheduled time through the real push and email adapters', async () => {
    const browser = await generateBrowserSubscription();
    const endpoint = `https://${PUSH_HOST}/send/abc123`;
    await insertReminder({
      pushEndpoint: endpoint,
      pushP256dh: browser.keys.p256dh,
      pushAuth: browser.keys.auth,
      email: 'push-person@example.com',
    });
    await insertReminder({ email: 'email-person@example.com' });
    const { counts, openDb } = countingOpenDb();
    const background: BackgroundTasks = { waitUntil: vi.fn() };
    const api = composeApi(loadConfig(reminderEnv), openDb);

    const result = await api.runScheduled(DUE, background);

    expect(result).toEqual({ considered: 2, sentPush: 1, sentEmail: 1, skipped: 0, failed: 0 });
    const push = requests.find((request) => request.url.hostname === PUSH_HOST);
    const email = requests.find((request) => request.url.hostname === 'api.brevo.com');
    expect(push?.url.href).toBe(endpoint);
    expect((push?.init.headers as Record<string, string>).authorization).toMatch(/^vapid t=/);
    expect(
      JSON.parse(
        await decryptPushPayload({
          body: push?.init.body as Uint8Array<ArrayBuffer>,
          userAgentPrivateKey: browser.privateKey,
          userAgentPublicKey: browser.publicKey,
          authSecret: browser.authSecret,
        }),
      ),
    ).toMatchObject({ url: '/today' });
    expect((email?.init.headers as Record<string, string>)['api-key']).toBe(BREVO_KEY);
    const mail = JSON.parse(email?.init.body as string);
    expect(mail.to).toEqual([{ email: 'email-person@example.com' }]);
    expect(mail.textContent).toContain(`${WEB_ORIGIN}/today`);
    // One handle is opened for the run and closed through the background task, like a request's.
    expect(background.waitUntil).toHaveBeenCalledTimes(1);
    await vi.mocked(background.waitUntil).mock.calls[0]?.[0];
    expect(counts).toEqual({ opened: 1, closed: 1 });
  });

  it('runs at the scheduled time it is given: nothing happens an hour earlier', async () => {
    await insertReminder({ email: 'person@example.com' });
    const api = composeApi(loadConfig(reminderEnv), countingOpenDb().openDb);

    const early = await api.runScheduled(new Date('2026-11-08T06:00:00Z'));
    const due = await api.runScheduled(DUE);

    expect(early).toEqual({ considered: 1, sentPush: 0, sentEmail: 0, skipped: 1, failed: 0 });
    expect(due.sentEmail).toBe(1);
  });

  it('logs counts only: no address, endpoint or key reaches the log', async () => {
    const browser = await generateBrowserSubscription();
    await insertReminder({
      pushEndpoint: `https://${PUSH_HOST}/send/very-private-endpoint`,
      pushP256dh: browser.keys.p256dh,
      pushAuth: browser.keys.auth,
    });
    await insertReminder({ email: 'private-address@example.com' });
    const api = composeApi(loadConfig(reminderEnv), countingOpenDb().openDb);

    await api.runScheduled(DUE);

    const line = logLines.find((entry) => entry.includes('reminders_run'));
    expect(JSON.parse(line ?? '{}')).toEqual({
      event: 'reminders_run',
      considered: 2,
      sentPush: 1,
      sentEmail: 1,
      skipped: 0,
      failed: 0,
    });
    const everything = logLines.join('\n');
    for (const secret of [
      'private-address',
      'very-private-endpoint',
      BREVO_KEY,
      browser.keys.auth,
    ]) {
      expect(everything).not.toContain(secret);
    }
  });

  it('sends nothing while no channel is configured, and leaves the day unclaimed', async () => {
    const browser = await generateBrowserSubscription();
    const userId = await insertReminder({
      pushEndpoint: `https://${PUSH_HOST}/send/abc123`,
      pushP256dh: browser.keys.p256dh,
      pushAuth: browser.keys.auth,
      email: 'person@example.com',
    });
    const api = composeApi(loadConfig(baseEnv), countingOpenDb().openDb);

    const result = await api.runScheduled(DUE);

    expect(result).toEqual({ considered: 1, sentPush: 0, sentEmail: 0, skipped: 1, failed: 0 });
    expect(requests).toEqual([]);
    const [row] = await real.db.select().from(reminder);
    expect(row).toMatchObject({ userId, lastSentOn: null });
  });

  it('closes its database handle and lets the failure through when the database is down', async () => {
    const { counts, openDb } = countingOpenDb(brokenDb);
    const api = composeApi(loadConfig(reminderEnv), openDb);

    await expect(api.runScheduled(DUE)).rejects.toThrow('database unreachable');

    expect(counts).toEqual({ opened: 1, closed: 1 });
  });
});
