import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiErrorCode } from '../src/enums/api-error-code.ts';
import worker from '../src/worker.ts';
import { TEST_ENCRYPTION_KEY } from './support/test-encryption-key.ts';

const SECRET = 'postgres://owner:hunter2-secret@db.example/neondb';

describe('Worker entry with invalid bindings', () => {
  afterEach(() => vi.restoreAllMocks());

  it('names a missing or malformed encryption key and never prints its value', async () => {
    const logged: string[] = [];
    vi.spyOn(console, 'error').mockImplementation((line: string) => {
      logged.push(line);
    });
    const badKey = 'short-key-value-9f3a';

    const response = await worker.fetch(
      new Request('https://api.test/health'),
      {
        DATABASE_URL: SECRET,
        NEON_AUTH_BASE_URL: 'https://ep.neonauth.example/neondb/auth',
        SCREENING_ENCRYPTION_KEY: badKey,
      },
      { waitUntil: vi.fn() },
    );

    expect(response.status).toBe(500);
    expect(JSON.parse(logged[0]!)).toEqual({
      error_type: 'ConfigError',
      settings: ['SCREENING_ENCRYPTION_KEY'],
    });
    expect(logged.join('')).not.toContain(badKey);
  });

  it('answers 500 without detail and names only the broken settings in its log', async () => {
    const logged: string[] = [];
    vi.spyOn(console, 'error').mockImplementation((line: string) => {
      logged.push(line);
    });
    const background = { waitUntil: vi.fn() };

    const response = await worker.fetch(
      new Request('https://api.test/health'),
      {
        DATABASE_URL: SECRET,
        SCREENING_ENCRYPTION_KEY: TEST_ENCRYPTION_KEY,
        NEON_AUTH_BASE_URL: 'not a url',
      },
      background,
    );
    const body = await response.text();

    expect(response.status).toBe(500);
    expect(JSON.parse(body)).toEqual({ error: ApiErrorCode.InternalError });
    expect(JSON.parse(logged[0]!)).toEqual({
      error_type: 'ConfigError',
      settings: ['NEON_AUTH_BASE_URL'],
    });
    expect(`${body}${logged.join('')}`).not.toContain('hunter2');
    expect(background.waitUntil).not.toHaveBeenCalled();
  });
});

describe('Worker scheduled entry with invalid bindings', () => {
  afterEach(() => vi.restoreAllMocks());

  it('names the broken reminder settings, never their values, and sends nothing', async () => {
    const logged: string[] = [];
    vi.spyOn(console, 'error').mockImplementation((line: string) => {
      logged.push(line);
    });
    const background = { waitUntil: vi.fn() };
    // Well formed (32 bytes, base64url), so only the two settings missing beside it are named.
    const privateKey = 'AAECAwQFBgcICQoLDA0ODxAREhMUFRYXGBkaGxwdHh8';

    await worker.scheduled(
      { scheduledTime: Date.parse('2026-11-08T07:00:00Z') },
      {
        DATABASE_URL: SECRET,
        SCREENING_ENCRYPTION_KEY: TEST_ENCRYPTION_KEY,
        NEON_AUTH_BASE_URL: 'https://ep.neonauth.example/neondb/auth',
        VAPID_PRIVATE_KEY: privateKey,
      },
      background,
    );

    expect(JSON.parse(logged[0]!)).toEqual({
      error_type: 'ConfigError',
      settings: ['VAPID_PUBLIC_KEY', 'VAPID_SUBJECT'],
    });
    expect(logged.join('')).not.toContain(privateKey);
    expect(logged.join('')).not.toContain('hunter2');
    expect(background.waitUntil).not.toHaveBeenCalled();
  });
});
