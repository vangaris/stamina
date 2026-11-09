import { createRemoteJWKSet } from 'jose';
import { createAiGateway, selectAiProvider } from './ai/index.ts';
import { createApp } from './app.ts';
import { createTokenVerifier } from './auth/index.ts';
import type { Config } from './config.ts';
import { createFieldCipher } from './crypto/index.ts';
import type { DbHandle, OpenDb } from './db/types.ts';
import { createErrorReporter } from './error-reporter.ts';
import {
  createNeonAuthEmailSource,
  INACTIVITY_SWEEP_EVENT,
  logInactivityError,
  sweepInactiveAccounts,
} from './inactivity/index.ts';
import {
  selectEmailSender,
  selectPushSender,
  sendDueReminders,
  webOriginOf,
  type ReminderRunResult,
  type ReminderSenders,
} from './reminders/index.ts';

/** The slice of a Worker's `ExecutionContext` the API needs: work that may outlive the response. */
export interface BackgroundTasks {
  waitUntil(promise: Promise<unknown>): void;
}

export interface Api {
  /**
   * Answers one request. The database handle is opened for this request and closed once the
   * response exists: through `background.waitUntil` when given (a Worker keeps running it after
   * replying), otherwise before returning.
   */
  fetch(request: Request, background?: BackgroundTasks): Promise<Response>;
  /**
   * Runs the reminder sender once for the instant `scheduledAt` (the cron trigger's scheduled time):
   * everyone whose daily Check-in reminder is due then gets it, by push or email. Opens its own
   * database handle (the owner connection, which reads every person's reminder) and closes it like
   * `fetch` does. Logs the counts and returns them; nothing about who. It then runs the inactivity
   * sweep (warns accounts unused for nearly 24 months, deletes the warned ones that did not come
   * back) on the same handle and logs its counts; a failure of either job does not stop the other.
   */
  runScheduled(scheduledAt: Date, background?: BackgroundTasks): Promise<ReminderRunResult>;
}

/**
 * The one place the API is assembled from its config: the verifier (with its JWKS cache), the
 * AI provider, the field cipher, the reminder senders, the request log and the error reporter are
 * built once; the database handle per request. The Node dev server and the Worker differ only in
 * the `openDb` they pass.
 *
 * The AI provider comes from `selectAiProvider(config.ai)`: Workers AI (free, Phase A) or
 * Anthropic (paid, Phase B) when `AI_PROVIDER` names it, and the "unavailable" provider otherwise
 * (rules and templates only). Either way every call goes through a gateway built per request,
 * on that request's database handle. The reminder channels work the same way: push from the VAPID
 * settings, email from the Brevo settings, each "unavailable" without its settings.
 */
export function composeApi(config: Config, openDb: OpenDb): Api {
  const auth = createTokenVerifier({
    keys: createRemoteJWKSet(new URL(config.neonAuth.jwksUrl)),
    issuer: config.neonAuth.issuer,
  });
  const cipher = createFieldCipher(config.screeningEncryptionKey);
  const aiProvider = selectAiProvider(config.ai);
  const errorReporter = config.sentry ? createErrorReporter(config.sentry) : undefined;
  const senders: ReminderSenders = {
    push: selectPushSender(config.reminders?.push),
    email: selectEmailSender(config.reminders?.email),
  };
  const webOrigin = webOriginOf(config.corsOrigins);
  const vapidPublicKey = config.reminders?.push?.publicKey;

  /** Closes a handle after its work; a failed close must not change the outcome. */
  async function release(handle: DbHandle, background?: BackgroundTasks) {
    const closed = handle.close().catch(() => {});
    if (background) background.waitUntil(closed);
    else await closed;
  }

  return {
    async fetch(request, background) {
      const handle = openDb();
      const app = createApp({
        db: handle.db,
        ai: createAiGateway(handle.db, {
          provider: aiProvider,
          pseudonymSecret: config.screeningEncryptionKey,
        }),
        auth,
        cipher,
        corsOrigins: config.corsOrigins,
        // One allowlisted JSON line per request goes to stdout (see `request-log.ts`).
        log: (line) => console.log(line),
        ...(errorReporter ? { errorReporter } : {}),
        ...(vapidPublicKey ? { vapidPublicKey } : {}),
      });
      try {
        return await app.fetch(request);
      } finally {
        // A failed close must not change the response; the next request opens its own handle.
        await release(handle, background);
      }
    },

    async runScheduled(scheduledAt, background) {
      const handle = openDb();
      try {
        // Neither job may stop the other: each failure is reported on its own. The reminder
        // run's failure is the cron invocation's; the sweep's is only reported.
        let reminders: ReminderRunResult | undefined;
        let remindersError: unknown;
        try {
          reminders = await sendDueReminders(handle.db, senders, scheduledAt, {
            ...(webOrigin ? { webOrigin } : {}),
          });
          // Counts only: never an address, an endpoint or a name.
          console.log(JSON.stringify({ event: 'reminders_run', ...reminders }));
        } catch (error) {
          remindersError = error;
          await errorReporter?.report(error, { requestId: crypto.randomUUID() });
        }

        try {
          const sweep = await sweepInactiveAccounts(handle.db, {
            emailSource: createNeonAuthEmailSource(handle.db),
            emailSender: senders.email,
            now: scheduledAt,
            ...(webOrigin ? { webOrigin } : {}),
          });
          console.log(JSON.stringify({ event: INACTIVITY_SWEEP_EVENT, ...sweep }));
        } catch (error) {
          logInactivityError(error);
          await errorReporter?.report(error, { requestId: crypto.randomUUID() });
        }

        if (reminders === undefined) throw remindersError;
        return reminders;
      } finally {
        await release(handle, background);
      }
    },
  };
}
