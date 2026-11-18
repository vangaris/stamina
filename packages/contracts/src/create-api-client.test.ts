import { describe, expect, it } from 'vitest';
import { ApiError } from './api-error.ts';
import { createApiClient } from './create-api-client.ts';
import { DatabaseStatus } from './enums/database-status.ts';
import { HealthStatus } from './enums/health-status.ts';

const USER_ID = '0192f3a4-5b6c-7d8e-9f01-23456789abcd';

function stubFetch(body: unknown, status = 200) {
  const requested: string[] = [];
  const authorizations: (string | null)[] = [];
  const fetchStub = (async (input: URL | RequestInfo, init?: RequestInit) => {
    requested.push(String(input));
    authorizations.push(new Headers(init?.headers).get('Authorization'));
    return Response.json(body, { status });
  }) as typeof fetch;
  return { fetchStub, requested, authorizations };
}

describe('createApiClient', () => {
  it('requests /health on the base URL and returns the parsed body', async () => {
    const { fetchStub, requested } = stubFetch({
      status: HealthStatus.Ok,
      database: DatabaseStatus.Up,
    });
    const client = createApiClient({ baseUrl: 'https://api.example/v1/', fetch: fetchStub });

    expect(await client.health()).toEqual({ status: HealthStatus.Ok, database: DatabaseStatus.Up });
    expect(requested).toEqual(['https://api.example/health']);
  });

  it('lists exercises from the names-only route and keeps just ids and names', async () => {
    const { fetchStub, requested } = stubFetch({
      exercises: [{ id: 'push-up', name: { en: 'Push-up', el: null } }],
    });
    const client = createApiClient({ baseUrl: 'https://api.example', fetch: fetchStub });

    expect(await client.listExercises()).toEqual([
      { id: 'push-up', name: { en: 'Push-up', el: null } },
    ]);
    expect(requested).toEqual(['https://api.example/exercises/names']);
  });

  it('treats a 503 with a degraded body as a result, not an error', async () => {
    const { fetchStub } = stubFetch(
      { status: HealthStatus.Degraded, database: DatabaseStatus.Down },
      503,
    );
    const client = createApiClient({ baseUrl: 'https://api.example', fetch: fetchStub });

    expect(await client.health()).toEqual({
      status: HealthStatus.Degraded,
      database: DatabaseStatus.Down,
    });
  });

  it('rejects a response that does not match the contract', async () => {
    const { fetchStub } = stubFetch({ status: 'fine', database: DatabaseStatus.Up });
    const client = createApiClient({ baseUrl: 'https://api.example', fetch: fetchStub });

    await expect(client.health()).rejects.toThrow();
  });

  describe('me', () => {
    it('sends the token from getToken as a bearer header and returns the user id', async () => {
      const { fetchStub, requested, authorizations } = stubFetch({ userId: USER_ID });
      const client = createApiClient({
        baseUrl: 'https://api.example',
        fetch: fetchStub,
        getToken: async () => 'jwt-1',
      });

      expect(await client.me()).toEqual({ userId: USER_ID });
      expect(requested).toEqual(['https://api.example/me']);
      expect(authorizations).toEqual(['Bearer jwt-1']);
    });

    it('asks for a fresh token on every call', async () => {
      const { fetchStub, authorizations } = stubFetch({ userId: USER_ID });
      let calls = 0;
      const client = createApiClient({
        baseUrl: 'https://api.example',
        fetch: fetchStub,
        getToken: async () => `jwt-${++calls}`,
      });

      await client.me();
      await client.me();

      expect(authorizations).toEqual(['Bearer jwt-1', 'Bearer jwt-2']);
    });

    it('sends no Authorization header when there is no token', async () => {
      const { fetchStub, authorizations } = stubFetch({ userId: USER_ID });
      const client = createApiClient({
        baseUrl: 'https://api.example',
        fetch: fetchStub,
        getToken: async () => undefined,
      });

      await client.me();

      expect(authorizations).toEqual([null]);
    });

    it('throws an ApiError carrying the status on a 401', async () => {
      const { fetchStub } = stubFetch({ error: 'unauthorized' }, 401);
      const client = createApiClient({ baseUrl: 'https://api.example', fetch: fetchStub });

      const error = await client.me().catch((caught: unknown) => caught);

      expect(error).toBeInstanceOf(ApiError);
      expect(error).toMatchObject({ status: 401 });
    });

    it('rejects a body that does not match the contract', async () => {
      const { fetchStub } = stubFetch({ userId: 42 });
      const client = createApiClient({ baseUrl: 'https://api.example', fetch: fetchStub });

      await expect(client.me()).rejects.toThrow();
    });
  });
});

describe('createApiClient profile and invite calls', () => {
  it('treats a 422 with a Rejected body as a result, and any other failure as an ApiError', async () => {
    const rejected = stubFetch({ status: 'rejected', reason: 'under-18' }, 422);
    const client = createApiClient({ baseUrl: 'https://api.example', fetch: rejected.fetchStub });
    const submission = {} as Parameters<typeof client.saveProfile>[0];

    expect(await client.saveProfile(submission)).toEqual({
      status: 'rejected',
      reason: 'under-18',
    });

    const broken = createApiClient({
      baseUrl: 'https://api.example',
      fetch: stubFetch({ error: 'bad' }, 400).fetchStub,
    });
    await expect(broken.saveProfile(submission)).rejects.toMatchObject({ status: 400 });
  });

  it('checks an invite without needing a token, and reads a null profile', async () => {
    const invite = stubFetch({ valid: true });
    const client = createApiClient({ baseUrl: 'https://api.example', fetch: invite.fetchStub });
    expect(await client.checkInvite('ABCDEFGH23')).toEqual({ valid: true });
    expect(invite.requested).toEqual(['https://api.example/invites/check']);

    const empty = createApiClient({
      baseUrl: 'https://api.example',
      fetch: stubFetch({ profile: null }).fetchStub,
    });
    expect(await empty.getProfile()).toBeNull();
  });
});

describe('createApiClient Meals calls', () => {
  it('asks for a day with a query string, and saves the setup with PUT, a 422 being a result', async () => {
    const day = stubFetch({ status: 'locked' });
    const client = createApiClient({ baseUrl: 'https://api.example', fetch: day.fetchStub });
    expect(await client.getNutrition('2026-11-06')).toEqual({ status: 'locked' });
    expect(day.requested).toEqual(['https://api.example/nutrition?date=2026-11-06']);

    const methods: (string | undefined)[] = [];
    const rejected = createApiClient({
      baseUrl: 'https://api.example',
      fetch: (async (_input: URL | RequestInfo, init?: RequestInit) => {
        methods.push(init?.method);
        return Response.json({ status: 'rejected', reason: 'nutrition-off' }, { status: 422 });
      }) as typeof fetch,
    });
    const setup = {} as Parameters<typeof rejected.saveNutritionSetup>[0];

    expect(await rejected.saveNutritionSetup(setup)).toEqual({
      status: 'rejected',
      reason: 'nutrition-off',
    });
    expect(methods).toEqual(['PUT']);
  });

  it('asks for another idea with POST to /nutrition/another-idea, a 422 being a result', async () => {
    const calls: { url: string; method: string | undefined; body: unknown }[] = [];
    const client = createApiClient({
      baseUrl: 'https://api.example',
      fetch: (async (input: URL | RequestInfo, init?: RequestInit) => {
        calls.push({
          url: String(input),
          method: init?.method,
          body: JSON.parse(String(init?.body)),
        });
        return Response.json({ status: 'rejected', reason: 'locked' }, { status: 422 });
      }) as typeof fetch,
    });

    expect(await client.anotherIdea({ date: '2026-11-06', slotIndex: 1 })).toEqual({
      status: 'rejected',
      reason: 'locked',
    });
    expect(calls).toEqual([
      {
        url: 'https://api.example/nutrition/another-idea',
        method: 'POST',
        body: { date: '2026-11-06', slotIndex: 1 },
      },
    ]);
  });
});

describe('createApiClient invite and feedback calls', () => {
  const ID = '0192f3a4-5b6c-7d8e-9f01-23456789abcd';

  it('reads the person’s own invites as an eligible or a not eligible answer', async () => {
    const eligible = stubFetch({
      eligible: true,
      invites: [{ code: 'ABCDEFGH23', redeemed: false }],
    });
    const client = createApiClient({ baseUrl: 'https://api.example', fetch: eligible.fetchStub });
    expect(await client.getInvites()).toEqual({
      eligible: true,
      invites: [{ code: 'ABCDEFGH23', redeemed: false }],
    });
    expect(eligible.requested).toEqual(['https://api.example/invites']);

    const notYet = createApiClient({
      baseUrl: 'https://api.example',
      fetch: stubFetch({ eligible: false }).fetchStub,
    });
    expect(await notYet.getInvites()).toEqual({ eligible: false });

    const malformed = createApiClient({
      baseUrl: 'https://api.example',
      fetch: stubFetch({ eligible: true }).fetchStub,
    });
    await expect(malformed.getInvites()).rejects.toThrow();
  });

  it('posts a note and the week-4 answer, and reads the prompt', async () => {
    const calls: { url: string; method?: string | undefined; body?: unknown }[] = [];
    const client = createApiClient({
      baseUrl: 'https://api.example',
      fetch: (async (input: URL | RequestInfo, init?: RequestInit) => {
        calls.push({
          url: String(input),
          method: init?.method,
          body: init?.body === undefined ? undefined : JSON.parse(String(init.body)),
        });
        return Response.json(
          String(input).endsWith('/prompt') ? { due: true } : { status: 'saved', recorded: true },
        );
      }) as typeof fetch,
    });

    expect(await client.submitFeedback({ id: ID, message: 'Hi' })).toEqual({
      status: 'saved',
      recorded: true,
    });
    expect(await client.getFeedbackPrompt()).toEqual({ due: true });
    expect(await client.answerWeek4({ id: ID, wouldPay: true, nps: 8 })).toEqual({
      status: 'saved',
      recorded: true,
    });
    expect(calls).toEqual([
      { url: 'https://api.example/feedback', method: 'POST', body: { id: ID, message: 'Hi' } },
      { url: 'https://api.example/feedback/prompt', method: 'GET' },
      {
        url: 'https://api.example/feedback/week4',
        method: 'POST',
        body: { id: ID, wouldPay: true, nps: 8 },
      },
    ]);
  });
});
