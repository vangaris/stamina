import { z } from 'zod';
import { AiCallError } from './ai-call-error.ts';
import {
  HTTP_TOO_MANY_REQUESTS,
  NO_AI_USAGE,
  WORKERS_AI_BASE_URL,
  WORKERS_AI_DEFAULT_MODEL,
  WORKERS_AI_EXHAUSTED_MESSAGE,
  WORKERS_AI_FREE_JSON_MODELS,
  WORKERS_AI_JSON_MODE_FAILURE,
  WORKERS_AI_MAX_OUTPUT_TOKENS,
  WORKERS_AI_TIMEOUT_MS,
} from './config.ts';
import { AiCallFailure } from './enums/ai-call-failure.ts';
import { WorkersAiErrorCode } from './enums/workers-ai-error-code.ts';
import { toStructuredOutputSchema } from './to-structured-output-schema.ts';
import type {
  AiProvider,
  AiRequest,
  AiResult,
  AiUsage,
  WorkersAiProviderOptions,
} from './types.ts';

/** The parts of a Workers AI REST response the adapter reads. */
const responseSchema = z.object({
  success: z.boolean().optional(),
  errors: z
    .array(z.object({ code: z.number().optional(), message: z.string().optional() }))
    .nullish(),
  result: z
    .object({
      response: z.unknown().optional(),
      usage: z
        .object({
          prompt_tokens: z.number().optional(),
          completion_tokens: z.number().optional(),
        })
        .nullish(),
    })
    .nullish(),
});

/**
 * Cloudflare Workers AI behind the provider interface (https://developers.cloudflare.com/workers-ai/):
 * free within 10,000 Neurons a day on the Workers Free plan, so `costMicroUsd` is always 0 and
 * nothing here can bill. One REST request per call: the prompt as the only user message and the
 * schema as JSON mode (`response_format`). The answer (`result.response`) is an object or a JSON
 * string; either way the caller's zod schema parses it. Only models that support JSON mode and
 * are included in the free plan are accepted; any other name throws at construction. Every
 * failure is an `AiCallError` with a fixed message: neither the token, the prompt nor the answer
 * ever reaches it. Past the daily allocation the API errors, which is a failed call (rules and
 * templates take over), never a charge.
 */
export function createWorkersAiProvider({
  accountId,
  apiToken,
  model = WORKERS_AI_DEFAULT_MODEL,
  fetch = globalThis.fetch,
  baseUrl = WORKERS_AI_BASE_URL,
}: WorkersAiProviderOptions): AiProvider {
  if (!WORKERS_AI_FREE_JSON_MODELS.includes(model)) {
    throw new Error(
      `Model "${model}" is not an allowed free Workers AI model with JSON mode (${WORKERS_AI_FREE_JSON_MODELS.join(', ')})`,
    );
  }
  const url = `${baseUrl}/accounts/${encodeURIComponent(accountId)}/ai/run/${model}`;

  return {
    available: true,
    async generateObject<T>({ prompt, schema }: AiRequest<T>): Promise<AiResult<T>> {
      let response: Response;
      try {
        response = await fetch(url, {
          method: 'POST',
          headers: {
            'content-type': 'application/json',
            authorization: `Bearer ${apiToken}`,
          },
          body: JSON.stringify({
            messages: [{ role: 'user', content: prompt }],
            response_format: {
              type: 'json_schema',
              json_schema: toStructuredOutputSchema(schema),
            },
            max_tokens: WORKERS_AI_MAX_OUTPUT_TOKENS,
          }),
          signal: AbortSignal.timeout(WORKERS_AI_TIMEOUT_MS),
        });
      } catch {
        throw new AiCallError(AiCallFailure.Network, model);
      }

      const parsed = responseSchema.safeParse(await response.json().catch(() => null));
      const errors = parsed.success ? (parsed.data.errors ?? []) : [];
      const failed = !response.ok || (parsed.success && parsed.data.success === false);
      if (failed) {
        const exhausted =
          response.status === HTTP_TOO_MANY_REQUESTS ||
          errors.some(
            ({ code, message }) =>
              code === WorkersAiErrorCode.NeuronsExhausted ||
              WORKERS_AI_EXHAUSTED_MESSAGE.test(message ?? ''),
          );
        const jsonMode = errors.some(({ message }) =>
          WORKERS_AI_JSON_MODE_FAILURE.test(message ?? ''),
        );
        throw new AiCallError(
          jsonMode && !exhausted ? AiCallFailure.Malformed : AiCallFailure.Http,
          model,
        );
      }
      if (!parsed.success || !parsed.data.result)
        throw new AiCallError(AiCallFailure.Malformed, model);

      const { response: answer, usage } = parsed.data.result;
      const used: AiUsage = usage
        ? {
            inputTokens: usage.prompt_tokens ?? 0,
            outputTokens: usage.completion_tokens ?? 0,
            costMicroUsd: 0,
          }
        : NO_AI_USAGE;
      let object;
      try {
        object = schema.parse(typeof answer === 'string' ? JSON.parse(answer) : answer);
      } catch {
        throw new AiCallError(AiCallFailure.Malformed, model, used);
      }
      return { object, model, usage: used };
    },
  };
}
