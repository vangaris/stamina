import { serve } from '@hono/node-server';
import type { AddressInfo } from 'node:net';
import { inject } from 'vitest';
import { createAiGateway, type AiLimits, type AiProvider } from '../../src/ai/index.ts';
import { createApp, type AppDeps } from '../../src/app.ts';
import { createFieldCipher } from '../../src/crypto/index.ts';
import { createPgDb } from '../../src/db/pg-client.ts';
import {
  sendDueReminders,
  type EmailSender,
  type PushSender,
  type ReminderSenders,
} from '../../src/reminders/index.ts';
import { createFakeAi } from './fake-ai.ts';
import { createFakeEmailSender } from './fake-email-sender.ts';
import { createFakePushSender } from './fake-push-sender.ts';
import { TEST_ENCRYPTION_KEY } from './test-encryption-key.ts';
import { createTestAuth } from './test-auth.ts';

/** The web origin the reminder email links to in tests. */
export const TEST_WEB_ORIGIN = 'https://stamina.test';

export interface TestApiOptions {
  databaseUrl?: string;
  /** Replaces the verifier built from the test's local JWKS (for example one whose key source is down). */
  auth?: AppDeps['auth'];
  /** Replaces the cipher built from the fixed test key (for example one with another key). */
  cipher?: AppDeps['cipher'];
  corsOrigins?: string[];
  log?: AppDeps['log'];
  errorReporter?: AppDeps['errorReporter'];
  /** Replaces the system clock (a Program starts the day after it; the AI caps count per UTC day and month; reminders are due by it). */
  now?: AppDeps['now'];
  /** Replaces the AI gateway's limits (daily calls, monthly cap, kill-switch share). */
  aiLimits?: Partial<AiLimits>;
  /** Replaces the fake AI provider (for example the unavailable one of Phase A). */
  aiProvider?: AiProvider;
  /** Turns tournament preparation on or off; omitted means the rules' own flag. */
  eventPrepReviewed?: AppDeps['eventPrepReviewed'];
  /** The key `GET /reminders` offers a browser to subscribe with; omitted means push is not configured. */
  vapidPublicKey?: AppDeps['vapidPublicKey'];
  /** Replaces the fake push channel (for example the unavailable one). */
  pushSender?: PushSender;
  /** Replaces the fake email channel (for example the unavailable one). */
  emailSender?: EmailSender;
}

/** Boots the real Hono app on a real port, backed by real Postgres, a fake AI provider and fake reminder channels. */
export async function startTestApi(options: TestApiOptions = {}) {
  const dbHandle = createPgDb(options.databaseUrl ?? inject('databaseUrl'));
  const ai = createFakeAi();
  const push = createFakePushSender();
  const email = createFakeEmailSender();
  const senders: ReminderSenders = {
    push: options.pushSender ?? push.sender,
    email: options.emailSender ?? email.sender,
  };
  const clock = options.now ?? (() => new Date());
  const testAuth = await createTestAuth();
  const cipher = options.cipher ?? createFieldCipher(TEST_ENCRYPTION_KEY);
  const gateway = createAiGateway(dbHandle.db, {
    provider: options.aiProvider ?? ai.provider,
    pseudonymSecret: TEST_ENCRYPTION_KEY,
    ...(options.aiLimits ? { limits: options.aiLimits } : {}),
    ...(options.now ? { now: options.now } : {}),
  });
  const app = createApp({
    db: dbHandle.db,
    ai: gateway,
    auth: options.auth ?? testAuth.verifier,
    cipher,
    corsOrigins: options.corsOrigins ?? [],
    // Request log lines are noise in test output unless a test captures them.
    log: options.log ?? (() => {}),
    ...(options.errorReporter ? { errorReporter: options.errorReporter } : {}),
    ...(options.now ? { now: options.now } : {}),
    ...(options.eventPrepReviewed === undefined
      ? {}
      : { eventPrepReviewed: options.eventPrepReviewed }),
    ...(options.vapidPublicKey ? { vapidPublicKey: options.vapidPublicKey } : {}),
  });

  const server = await new Promise<ReturnType<typeof serve>>((resolve) => {
    const s = serve({ fetch: app.fetch, port: 0, hostname: '127.0.0.1' }, () => resolve(s));
  });
  const { port } = server.address() as AddressInfo;

  return {
    /** The real Hono app, so a test can add a route (for example one that throws). */
    app,
    baseUrl: `http://127.0.0.1:${port}`,
    ai,
    /** The gateway the app's model calls go through, on the same fake provider. */
    gateway,
    /** The cipher the app uses, so a test can read an encrypted column. */
    cipher,
    /** The fake push channel: what it was asked to send, and how it answers next. */
    push,
    /** The fake email channel: what it was asked to send, and how it answers next. */
    email,
    /**
     * One reminder sender run on the same database and channels, at `at` (default: the app's
     * clock): the function the Worker's cron trigger calls, so tests drive the schedule with a
     * clock they own. The email links to `TEST_WEB_ORIGIN`.
     */
    sendReminders: (at: Date = clock()) =>
      sendDueReminders(dbHandle.db, senders, at, { webOrigin: TEST_WEB_ORIGIN }),
    /** The same database the app uses, connected as the migrating user (a superuser here, so RLS-exempt). */
    db: dbHandle.db,
    /** Signs a token the app accepts for `userId` (or a deliberately bad one, via options). */
    signToken: testAuth.signToken,
    async close() {
      await new Promise<void>((resolve, reject) =>
        server.close((e) => (e ? reject(e) : resolve())),
      );
      await dbHandle.close();
    },
  };
}
