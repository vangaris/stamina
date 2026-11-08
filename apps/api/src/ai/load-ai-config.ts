import { z } from 'zod';
import { ANTHROPIC_PRICES, WORKERS_AI_FREE_JSON_MODELS } from './config.ts';
import { AiProviderName } from './enums/ai-provider-name.ts';
import type { AiConfig } from './types.ts';

/** An unset variable and an empty one mean the same: not set. */
const optionalText = z.preprocess(
  (value) => (typeof value === 'string' && value.trim() === '' ? undefined : value),
  z.string().trim().optional(),
);

const aiEnvSchema = z
  .object({
    /** Which provider answers. Unset keeps the "unavailable" provider: rules and templates only. */
    AI_PROVIDER: z.preprocess(
      (value) => (typeof value === 'string' && value.trim() === '' ? undefined : value),
      z.enum(AiProviderName).optional(),
    ),
    /** Optional model name; each provider has a default and an allowlist. */
    AI_MODEL: optionalText,
    /** Secret. Needed only with `AI_PROVIDER=anthropic`; on its own it enables nothing. */
    ANTHROPIC_API_KEY: optionalText,
    CLOUDFLARE_ACCOUNT_ID: optionalText,
    /** Secret. A dedicated Workers AI token (Read and Edit), never the deploy token. */
    WORKERS_AI_API_TOKEN: optionalText,
  })
  .superRefine((env, ctx) => {
    const missing = (path: string, message: string) =>
      ctx.addIssue({ code: 'custom', path: [path], message });
    if (env.AI_PROVIDER === AiProviderName.Anthropic) {
      if (!env.ANTHROPIC_API_KEY)
        missing('ANTHROPIC_API_KEY', 'required when AI_PROVIDER=anthropic');
      if (env.AI_MODEL && !(env.AI_MODEL in ANTHROPIC_PRICES)) {
        missing('AI_MODEL', 'not a known Anthropic model');
      }
    }
    if (env.AI_PROVIDER === AiProviderName.WorkersAi) {
      if (!env.CLOUDFLARE_ACCOUNT_ID) {
        missing('CLOUDFLARE_ACCOUNT_ID', 'required when AI_PROVIDER=workers-ai');
      }
      if (!env.WORKERS_AI_API_TOKEN) {
        missing('WORKERS_AI_API_TOKEN', 'required when AI_PROVIDER=workers-ai');
      }
      if (env.AI_MODEL && !WORKERS_AI_FREE_JSON_MODELS.includes(env.AI_MODEL)) {
        missing('AI_MODEL', 'not an allowed free Workers AI model with JSON mode');
      }
    }
  });

/**
 * Reads the AI settings from an environment. `undefined` when `AI_PROVIDER` is unset (a stray
 * `ANTHROPIC_API_KEY` alone never turns paid calls on). Throws a `ZodError` naming the setting
 * (never its value) when the selected provider lacks its credentials or `AI_MODEL` is not allowed.
 */
export function loadAiConfig(env: Record<string, string | undefined>): AiConfig | undefined {
  const parsed = aiEnvSchema.parse(env);
  const model = parsed.AI_MODEL ? { model: parsed.AI_MODEL } : {};
  switch (parsed.AI_PROVIDER) {
    case AiProviderName.Anthropic:
      return { provider: AiProviderName.Anthropic, apiKey: parsed.ANTHROPIC_API_KEY!, ...model };
    case AiProviderName.WorkersAi:
      return {
        provider: AiProviderName.WorkersAi,
        accountId: parsed.CLOUDFLARE_ACCOUNT_ID!,
        apiToken: parsed.WORKERS_AI_API_TOKEN!,
        ...model,
      };
    case undefined:
      return undefined;
  }
}
