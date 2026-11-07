import { describe, expect, it } from 'vitest';
import { ZodError } from 'zod';
import {
  AiProviderName,
  loadAiConfig,
  selectAiProvider,
  unavailableAiProvider,
} from '../src/ai/index.ts';
import { loadConfig } from '../src/config.ts';
import { TEST_ENCRYPTION_KEY } from './support/test-encryption-key.ts';

const WORKERS = {
  AI_PROVIDER: 'workers-ai',
  CLOUDFLARE_ACCOUNT_ID: 'acc123',
  WORKERS_AI_API_TOKEN: 'cf-token',
};
const select = (env: Record<string, string>) => selectAiProvider(loadAiConfig(env));
const settingsOf = (env: Record<string, string>) => {
  try {
    loadAiConfig(env);
  } catch (error) {
    expect(error).toBeInstanceOf(ZodError);
    return (error as ZodError).issues.map((issue) => issue.path.join('.')).sort();
  }
  return [];
};

describe('selecting the AI provider', () => {
  it('is the unavailable provider when AI_PROVIDER is unset or empty', () => {
    expect(select({})).toBe(unavailableAiProvider);
    expect(select({ AI_PROVIDER: '' })).toBe(unavailableAiProvider);
  });

  it('ignores an ANTHROPIC_API_KEY on its own, so a stray key never starts paid calls', () => {
    expect(select({ ANTHROPIC_API_KEY: 'sk-ant-stray' })).toBe(unavailableAiProvider);
  });

  it('refuses a provider that lacks its credentials, naming the settings', () => {
    expect(settingsOf({ AI_PROVIDER: 'anthropic' })).toEqual(['ANTHROPIC_API_KEY']);
    expect(settingsOf({ AI_PROVIDER: 'workers-ai' })).toEqual([
      'CLOUDFLARE_ACCOUNT_ID',
      'WORKERS_AI_API_TOKEN',
    ]);
    expect(settingsOf({ ...WORKERS, WORKERS_AI_API_TOKEN: '  ' })).toEqual([
      'WORKERS_AI_API_TOKEN',
    ]);
  });

  it('refuses an unknown AI_PROVIDER', () => {
    expect(settingsOf({ AI_PROVIDER: 'openai' })).toEqual(['AI_PROVIDER']);
  });

  it('builds Workers AI with the default model', () => {
    const config = loadAiConfig(WORKERS);
    expect(config).toEqual({
      provider: AiProviderName.WorkersAi,
      accountId: 'acc123',
      apiToken: 'cf-token',
    });
    expect(selectAiProvider(config).available).toBe(true);
  });

  it('builds Anthropic only when it is named and has its key', () => {
    const provider = select({ AI_PROVIDER: 'anthropic', ANTHROPIC_API_KEY: 'sk-ant' });
    expect(provider.available).toBe(true);
  });

  it('honours AI_MODEL only from the provider allowlist', () => {
    const model = '@cf/meta/llama-3.1-8b-instruct';
    expect(loadAiConfig({ ...WORKERS, AI_MODEL: model })).toMatchObject({ model });
    expect(settingsOf({ ...WORKERS, AI_MODEL: '@cf/moonshotai/kimi-k2.5' })).toEqual(['AI_MODEL']);
    expect(
      settingsOf({ AI_PROVIDER: 'anthropic', ANTHROPIC_API_KEY: 'k', AI_MODEL: model }),
    ).toEqual(['AI_MODEL']);
  });

  it('fails the whole config fast, so a Worker with a half-set provider never starts', () => {
    const base = {
      DATABASE_URL: 'postgres://u:p@127.0.0.1:5432/db',
      SCREENING_ENCRYPTION_KEY: TEST_ENCRYPTION_KEY,
      NEON_AUTH_BASE_URL: 'https://ep-x.neonauth.eu-central-1.aws.neon.tech/neondb/auth',
    };
    expect(loadConfig(base).ai).toBeUndefined();
    expect(loadConfig({ ...base, ...WORKERS }).ai?.provider).toBe(AiProviderName.WorkersAi);
    expect(() => loadConfig({ ...base, AI_PROVIDER: 'workers-ai' })).toThrow(ZodError);
  });
});
