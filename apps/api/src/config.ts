import { loadAiConfig, type AiConfig } from './ai/index.ts';
import { loadRemindersConfig, type RemindersConfig } from './reminders/index.ts';
import { isEuSentryDsn } from '@stamina/safe-log';
import { z } from 'zod';
import { isValidFieldKey } from './crypto/index.ts';
import { SentryEnvironment } from './enums/sentry-environment.ts';

const JWKS_PATH = '/.well-known/jwks.json';

/** Any http(s) URL, including `localhost` and IP hosts (local dev and the e2e fake auth server); never throws. */
const isHttpUrl = (value: string) =>
  URL.canParse(value) && /^https?:$/.test(new URL(value).protocol);

const envSchema = z.object({
  DATABASE_URL: z.string().min(1),
  /** Neon Auth `base_url` (it ends with `/auth`): its JWKS and token issuer are derived from it. */
  NEON_AUTH_BASE_URL: z.string().refine(isHttpUrl, 'NEON_AUTH_BASE_URL must be an http(s) URL'),
  /**
   * Secret. Base64 of exactly 32 random bytes (`openssl rand -base64 32`): the AES-256-GCM key
   * that encrypts Screening answers. Each environment has its own; a bad value fails fast.
   */
  SCREENING_ENCRYPTION_KEY: z
    .string()
    .refine(isValidFieldKey, 'SCREENING_ENCRYPTION_KEY must be base64 of exactly 32 bytes'),
  /** Comma-separated web origins allowed to call the API; `https://*.example.pages.dev` matches subdomains. */
  CORS_ORIGINS: z.string().default(''),
  /** Sentry EU DSN. Unset or empty disables error reporting. */
  SENTRY_DSN: z
    .string()
    .trim()
    .refine(
      (dsn) => dsn === '' || isEuSentryDsn(dsn),
      'SENTRY_DSN must be an https DSN on *.de.sentry.io',
    )
    .optional(),
  /**
   * The AI settings (`AI_PROVIDER`, `AI_MODEL`, `ANTHROPIC_API_KEY`, `CLOUDFLARE_ACCOUNT_ID`,
   * `WORKERS_AI_API_TOKEN`) are validated by `loadAiConfig`: `AI_PROVIDER` unset keeps the
   * "unavailable" provider (rules and templates), and a selected provider without its
   * credentials fails fast.
   */
  /**
   * The reminder settings (`VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` for push;
   * `BREVO_API_KEY`, `SENDER_EMAIL`, optional `SENDER_NAME` for email) are validated by
   * `loadRemindersConfig`: a channel with none of its settings is unavailable, and one with only
   * some of them fails fast, naming the settings and never their values.
   */
  SENTRY_ENVIRONMENT: z.enum(SentryEnvironment).default(SentryEnvironment.Production),
});

export interface NeonAuthConfig {
  /** `<base>/.well-known/jwks.json`: the public keys the API verifies sign-in tokens with. */
  jwksUrl: string;
  /** The origin of the base URL; every token's `iss` must equal it. */
  issuer: string;
}

export interface Config {
  databaseUrl: string;
  corsOrigins: string[];
  /** Base64 of the 32-byte Screening encryption key. Never logged. */
  screeningEncryptionKey: string;
  neonAuth: NeonAuthConfig;
  /** Present only when `AI_PROVIDER` is set (and its credentials are valid). Never logged. */
  ai?: AiConfig;
  /** Present only when a reminder channel is configured (push and email separately). Never logged. */
  reminders?: RemindersConfig;
  /** Present only when `SENTRY_DSN` is set. */
  sentry?: { dsn: string; environment: SentryEnvironment };
}

function neonAuthConfig(baseUrl: string): NeonAuthConfig {
  const base = new URL(baseUrl);
  return {
    jwksUrl: `${base.origin}${base.pathname.replace(/\/+$/, '')}${JWKS_PATH}`,
    issuer: base.origin,
  };
}

export function loadConfig(env: Record<string, string | undefined>): Config {
  const parsed = envSchema.parse(env);
  const ai = loadAiConfig(env);
  const reminders = loadRemindersConfig(env);
  return {
    databaseUrl: parsed.DATABASE_URL,
    screeningEncryptionKey: parsed.SCREENING_ENCRYPTION_KEY,
    neonAuth: neonAuthConfig(parsed.NEON_AUTH_BASE_URL),
    corsOrigins: parsed.CORS_ORIGINS.split(',')
      .map((o) => o.trim())
      .filter(Boolean),
    ...(ai ? { ai } : {}),
    ...(reminders ? { reminders } : {}),
    ...(parsed.SENTRY_DSN
      ? { sentry: { dsn: parsed.SENTRY_DSN, environment: parsed.SENTRY_ENVIRONMENT } }
      : {}),
  };
}
