import { ZodError } from 'zod';
import { composeApi, type Api, type BackgroundTasks } from './compose.ts';
import { configErrorResponse, logConfigError } from './config-error-response.ts';
import { loadConfig } from './config.ts';
import { createNeonDb } from './db/neon-client.ts';

/**
 * Cloudflare Workers bindings (see `wrangler.jsonc` and `docs/infra.md`). Secrets and vars all
 * arrive as strings; `loadConfig` validates them.
 */
export interface WorkerEnv {
  /** Secret. */
  DATABASE_URL?: string;
  /** Secret: base64 of the 32-byte Screening encryption key. */
  SCREENING_ENCRYPTION_KEY?: string;
  /** Secret, optional. */
  SENTRY_DSN?: string;
  /** Optional: `workers-ai` (free, Phase A) or `anthropic` (paid); unset means rules and templates only. */
  AI_PROVIDER?: string;
  /** Optional: a model name from the selected provider's allowlist. */
  AI_MODEL?: string;
  /** Secret, required with `AI_PROVIDER=anthropic`; on its own it enables nothing. */
  ANTHROPIC_API_KEY?: string;
  /** Var, required with `AI_PROVIDER=workers-ai`. */
  CLOUDFLARE_ACCOUNT_ID?: string;
  /** Secret, required with `AI_PROVIDER=workers-ai`: a dedicated Workers AI token, not the deploy token. */
  WORKERS_AI_API_TOKEN?: string;
  /** Optional, with the other two `VAPID_*` settings: base64url VAPID public key; turns Web Push on. */
  VAPID_PUBLIC_KEY?: string;
  /** Secret, with `VAPID_PUBLIC_KEY`: base64url VAPID private key. */
  VAPID_PRIVATE_KEY?: string;
  /** With `VAPID_PUBLIC_KEY`: a `mailto:` address or `https:` URL the push services can reach the operator at. */
  VAPID_SUBJECT?: string;
  /** Secret, optional, with `SENDER_EMAIL`: a Brevo API key; turns reminder emails on. */
  BREVO_API_KEY?: string;
  /** With `BREVO_API_KEY`: the verified Brevo sender address. */
  SENDER_EMAIL?: string;
  /** Optional: the sender's display name (default "Stamina"). */
  SENDER_NAME?: string;
  NEON_AUTH_BASE_URL?: string;
  CORS_ORIGINS?: string;
  SENTRY_ENVIRONMENT?: string;
}

/** The slice of a Worker's `ScheduledController` the API needs: when the cron trigger was due. */
export interface ScheduledTrigger {
  /** Milliseconds since the epoch. */
  scheduledTime: number;
}

/** Bindings are fixed for the life of an isolate, so everything not per-request is built once. */
let api: Api | undefined;

function apiFor(env: WorkerEnv): Api {
  if (!api) {
    const config = loadConfig({ ...env });
    api = composeApi(config, () => createNeonDb(config.databaseUrl));
  }
  return api;
}

export default {
  async fetch(request: Request, env: WorkerEnv, ctx: BackgroundTasks): Promise<Response> {
    let ready: Api;
    try {
      ready = apiFor(env);
    } catch (error) {
      if (error instanceof ZodError) return configErrorResponse(error);
      throw error;
    }
    return ready.fetch(request, ctx);
  },

  /**
   * The cron trigger (every 15 minutes, set by `scripts/workers-deploy.mjs` in production): sends
   * the daily Check-in reminders that are due at the trigger's scheduled time. Bad bindings are
   * logged by setting name only, as for a request; the run then does nothing.
   */
  async scheduled(trigger: ScheduledTrigger, env: WorkerEnv, ctx: BackgroundTasks): Promise<void> {
    let ready: Api;
    try {
      ready = apiFor(env);
    } catch (error) {
      if (error instanceof ZodError) return logConfigError(error);
      throw error;
    }
    await ready.runScheduled(new Date(trigger.scheduledTime), ctx);
  },
};
