import type { AiLimits, AiUsage, AnthropicPrice } from './types.ts';

/** The domain label the pseudonym key is derived under, so the Screening key is never used raw. */
export const PSEUDONYM_KEY_LABEL = 'stamina:llm-call-pseudonym:v1';

/** Spec "AI layer, Caps": 15 calls per user per day, provider hard cap $10 per month, kill switch at 80 %. */
export const DEFAULT_AI_LIMITS: AiLimits = {
  userCallsPerDay: 15,
  monthlyCapMicroUsd: 10_000_000,
  killSwitchShare: 0.8,
};

/** The model recorded for a failed call whose provider named none. */
export const UNKNOWN_MODEL = 'unknown';

export const TOKENS_PER_MILLION = 1_000_000;

export const ANTHROPIC_BASE_URL = 'https://api.anthropic.com';
/** The Messages API version header (https://platform.claude.com/docs/en/api/versioning). */
export const ANTHROPIC_VERSION = '2026-10-21';
/** Claude Haiku 5.5, the production model (spec "AI layer"). */
export const ANTHROPIC_MODEL = 'claude-haiku-5-5';
/**
 * Millionths of a US dollar per million tokens, for prompts up to 100,000 tokens: $0.10 in,
 * $0.50 out (https://platform.claude.com/docs/en/models/haiku-5-5/overview). Our prompts are
 * far below that tier. A model missing here cannot be priced, so the adapter refuses to start.
 */
export const ANTHROPIC_PRICES: Readonly<Record<string, AnthropicPrice>> = {
  [ANTHROPIC_MODEL]: { inputMicroUsdPerMillion: 100_000, outputMicroUsdPerMillion: 500_000 },
};
/** Headroom for the answer and any thinking; it also bounds what one call can cost. */
export const ANTHROPIC_MAX_OUTPUT_TOKENS = 4096;
/** Picking from a list and drafting from a name need little thinking. */
export const ANTHROPIC_EFFORT = 'low';
/** A call that takes longer is a failure the caller falls back from. */
export const ANTHROPIC_TIMEOUT_MS = 20_000;

/** What a call that was never billed used. */
export const NO_AI_USAGE: AiUsage = { inputTokens: 0, outputTokens: 0, costMicroUsd: 0 };

/**
 * Keywords the provider's structured outputs reject (https://platform.claude.com/docs/en/build-with-claude/structured-outputs,
 * "JSON Schema limitations"). They are dropped from what is sent; the answer is still parsed with
 * the full zod schema afterwards, so the constraints are enforced locally.
 */
export const STRUCTURED_OUTPUT_UNSUPPORTED_KEYWORDS: readonly string[] = [
  '$schema',
  'minimum',
  'maximum',
  'exclusiveMinimum',
  'exclusiveMaximum',
  'multipleOf',
  'minLength',
  'maxLength',
  'maxItems',
  'uniqueItems',
];
/** Array `minItems` is supported only as 0 or 1. */
export const STRUCTURED_OUTPUT_MAX_MIN_ITEMS = 1;
/** JSON Schema keywords whose value maps names to schemas: the names are the caller's, not keywords. */
export const SCHEMA_MAP_KEYWORDS: readonly string[] = [
  'properties',
  'patternProperties',
  '$defs',
  'definitions',
];

export const WORKERS_AI_BASE_URL = 'https://api.cloudflare.com/client/v4';
/** Llama 3.3 70B: about 470 Neurons per meal-day call, so about 21 calls a day inside the free 10,000. */
export const WORKERS_AI_DEFAULT_MODEL = '@cf/meta/llama-3.3-70b-instruct-fp8-fast';
/**
 * The Workers AI models that support JSON mode and are included in the Workers Free plan. Any
 * other name is refused at construction: the paid-only models (`@cf/moonshotai/kimi-*`,
 * `@cf/zai-org/glm-5*`, `@cf/deepseek-ai/deepseek-v4*`) must never be reachable by a typo.
 */
export const WORKERS_AI_FREE_JSON_MODELS: readonly string[] = [
  WORKERS_AI_DEFAULT_MODEL,
  '@cf/meta/llama-3.1-8b-instruct',
  '@cf/meta/llama-3-8b-instruct',
  '@hf/nousresearch/hermes-2-pro-mistral-7b',
  '@cf/deepseek-ai/deepseek-r1-distill-qwen-32b',
];
/** Headroom for the answer; it also bounds what one call can use of the daily Neurons. */
export const WORKERS_AI_MAX_OUTPUT_TOKENS = 4096;
/** The 70B model is slower than a hosted Haiku; a call that takes longer is a failure to fall back from. */
export const WORKERS_AI_TIMEOUT_MS = 30_000;
/** What Workers AI says when the model could not produce output matching the schema. */
export const WORKERS_AI_JSON_MODE_FAILURE = /json mode/i;
/** What Workers AI says when the free daily allocation is gone (besides its error code). */
export const WORKERS_AI_EXHAUSTED_MESSAGE = /neurons|daily free allocation/i;
/** HTTP status for "too many requests". */
export const HTTP_TOO_MANY_REQUESTS = 429;
