import { afterEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { AiCallError, AiCallFailure, AiPurpose, createWorkersAiProvider } from '../src/ai/index.ts';

const schema = z.object({ answer: z.string().max(20), count: z.number().int().min(0).max(9) });
const REQUEST = { purpose: AiPurpose.MealIdea, prompt: 'Pick things.', schema };
const TOKEN = 'cf-secret-token-123';
const ACCOUNT = 'acc123';
const DEFAULT_MODEL = '@cf/meta/llama-3.3-70b-instruct-fp8-fast';

/** What the Workers AI REST API returns, in the shape its documentation gives. */
const runResponse = (result: Record<string, unknown> = {}) => ({
  result: {
    response: { answer: 'ok', count: 2 },
    usage: { prompt_tokens: 1000, completion_tokens: 500, total_tokens: 1500 },
    ...result,
  },
  success: true,
  errors: [],
  messages: [],
});

interface Seen {
  url: string;
  headers: Record<string, string>;
  body: Record<string, unknown>;
}

function providerWith(respond: () => Response | Promise<Response>, model?: string) {
  const seen: Seen[] = [];
  const stub = (async (url: string | URL | Request, init?: RequestInit) => {
    seen.push({
      url: String(url),
      headers: init?.headers as Record<string, string>,
      body: JSON.parse(String(init?.body)),
    });
    return respond();
  }) as typeof fetch;
  return {
    provider: createWorkersAiProvider({
      accountId: ACCOUNT,
      apiToken: TOKEN,
      fetch: stub,
      ...(model ? { model } : {}),
    }),
    seen,
  };
}
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
const failed = (code: number, message: string, status = 200) =>
  json({ result: null, success: false, errors: [{ code, message }], messages: [] }, status);

const failureOf = async (promise: Promise<unknown>) => {
  const error = await promise.then(
    () => undefined,
    (e: unknown) => e,
  );
  expect(error).toBeInstanceOf(AiCallError);
  return error as AiCallError;
};

afterEach(() => vi.restoreAllMocks());

describe('the Workers AI provider', () => {
  it('sends one run request with the bearer token and JSON mode', async () => {
    const { provider, seen } = providerWith(() => json(runResponse()));
    await provider.generateObject(REQUEST);

    expect(seen).toHaveLength(1);
    expect(seen[0]?.url).toBe(
      `https://api.cloudflare.com/client/v4/accounts/${ACCOUNT}/ai/run/${DEFAULT_MODEL}`,
    );
    expect(seen[0]?.headers.authorization).toBe(`Bearer ${TOKEN}`);
    expect(seen[0]?.body).toMatchObject({
      messages: [{ role: 'user', content: 'Pick things.' }],
      response_format: {
        type: 'json_schema',
        json_schema: { type: 'object', required: ['answer', 'count'] },
      },
      max_tokens: 4096,
    });
  });

  it('parses an answer that is an object, with free usage', async () => {
    const { provider } = providerWith(() => json(runResponse()));
    expect(await provider.generateObject(REQUEST)).toEqual({
      object: { answer: 'ok', count: 2 },
      model: DEFAULT_MODEL,
      usage: { inputTokens: 1000, outputTokens: 500, costMicroUsd: 0 },
    });
  });

  it('parses an answer that is a JSON string', async () => {
    const { provider } = providerWith(() =>
      json(runResponse({ response: JSON.stringify({ answer: 'str', count: 1 }) })),
    );
    expect((await provider.generateObject(REQUEST)).object).toEqual({ answer: 'str', count: 1 });
  });

  it('reports zero usage when the response has none', async () => {
    const { provider } = providerWith(() => json(runResponse({ usage: undefined })));
    expect((await provider.generateObject(REQUEST)).usage).toEqual({
      inputTokens: 0,
      outputTokens: 0,
      costMicroUsd: 0,
    });
  });

  it('answers with the model it was given when it is an allowed free model', async () => {
    const model = '@cf/meta/llama-3.1-8b-instruct';
    const { provider, seen } = providerWith(() => json(runResponse()), model);
    expect((await provider.generateObject(REQUEST)).model).toBe(model);
    expect(seen[0]?.url).toMatch(new RegExp(`/ai/run/${model}$`));
  });

  it.each([
    '@cf/moonshotai/kimi-k2.5',
    '@cf/zai-org/glm-5-air',
    '@cf/deepseek-ai/deepseek-v4-flash',
    'not-a-model',
  ])('refuses %s at construction', (model) => {
    expect(() => createWorkersAiProvider({ accountId: ACCOUNT, apiToken: TOKEN, model })).toThrow(
      /not an allowed free Workers AI model/,
    );
  });

  it('maps HTTP 429 to a failed call', async () => {
    const { provider } = providerWith(() => failed(3040, 'Too many requests', 429));
    expect((await failureOf(provider.generateObject(REQUEST))).failure).toBe(AiCallFailure.Http);
  });

  it('maps the exhausted daily allocation to a failed call', async () => {
    const { provider } = providerWith(() =>
      failed(4006, 'you have used up your daily free allocation of 10,000 neurons'),
    );
    expect((await failureOf(provider.generateObject(REQUEST))).failure).toBe(AiCallFailure.Http);
  });

  it('maps success:false to a failed call', async () => {
    const { provider } = providerWith(() => failed(1000, 'Something broke'));
    const error = await failureOf(provider.generateObject(REQUEST));
    expect(error.failure).toBe(AiCallFailure.Http);
    expect(error.model).toBe(DEFAULT_MODEL);
  });

  it("maps 'JSON Mode couldn't be met' to Malformed, even on an error status", async () => {
    for (const status of [200, 400]) {
      const { provider } = providerWith(() => failed(5024, "JSON Mode couldn't be met", status));
      expect((await failureOf(provider.generateObject(REQUEST))).failure).toBe(
        AiCallFailure.Malformed,
      );
    }
  });

  it('maps a plain HTTP error status to a failed call', async () => {
    const { provider } = providerWith(() => new Response('oops', { status: 500 }));
    expect((await failureOf(provider.generateObject(REQUEST))).failure).toBe(AiCallFailure.Http);
  });

  it('maps a network error to Network', async () => {
    const provider = createWorkersAiProvider({
      accountId: ACCOUNT,
      apiToken: TOKEN,
      fetch: (async () => {
        throw new TypeError('offline');
      }) as typeof fetch,
    });
    expect((await failureOf(provider.generateObject(REQUEST))).failure).toBe(AiCallFailure.Network);
  });

  it('maps an answer that fails the schema to Malformed, keeping its usage', async () => {
    const { provider } = providerWith(() => json(runResponse({ response: { answer: 1 } })));
    const error = await failureOf(provider.generateObject(REQUEST));
    expect(error.failure).toBe(AiCallFailure.Malformed);
    expect(error.usage).toEqual({ inputTokens: 1000, outputTokens: 500, costMicroUsd: 0 });
  });

  it('maps an answer string that is not JSON, and a body that is not an envelope, to Malformed', async () => {
    const notJson = providerWith(() => json(runResponse({ response: 'not json' })));
    expect((await failureOf(notJson.provider.generateObject(REQUEST))).failure).toBe(
      AiCallFailure.Malformed,
    );
    const noEnvelope = providerWith(() => new Response('<html>', { status: 200 }));
    expect((await failureOf(noEnvelope.provider.generateObject(REQUEST))).failure).toBe(
      AiCallFailure.Malformed,
    );
  });

  it('never leaks the token, the prompt or the answer into errors or logs', async () => {
    const spies = (['log', 'error', 'warn', 'info'] as const).map((m) =>
      vi.spyOn(console, m).mockImplementation(() => {}),
    );
    const cases = [
      () => failed(1000, `bad token ${TOKEN}`),
      () => json(runResponse({ response: { answer: 1 } })),
    ];
    for (const respond of cases) {
      const { provider } = providerWith(respond);
      const error = await failureOf(provider.generateObject(REQUEST));
      const dump = `${error.message}${JSON.stringify(error)}${error.stack ?? ''}`;
      expect(dump).not.toContain(TOKEN);
      expect(dump).not.toContain('Pick things.');
    }
    for (const spy of spies) expect(spy).not.toHaveBeenCalled();
  });
});
