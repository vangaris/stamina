import { describe, expect, it } from 'vitest';
import { ZodError } from 'zod';
import { loadConfig } from '../src/config.ts';
import {
  loadRemindersConfig,
  selectEmailSender,
  selectPushSender,
  unavailableEmailSender,
  unavailablePushSender,
  webOriginOf,
} from '../src/reminders/index.ts';
import { TEST_ENCRYPTION_KEY } from './support/test-encryption-key.ts';
import { generateVapidKeys } from './support/web-push-fixtures.ts';

const CORE = {
  DATABASE_URL: 'postgres://u:p@127.0.0.1:5432/db',
  SCREENING_ENCRYPTION_KEY: TEST_ENCRYPTION_KEY,
  NEON_AUTH_BASE_URL: 'https://ep-x.neonauth.eu-central-1.aws.neon.tech/neondb/auth',
};
const EMAIL = {
  BREVO_API_KEY: 'xkeysib-secret-key-123',
  SENDER_EMAIL: 'hello@example.eu',
};

/** The settings a thrown `ZodError` names, and whether any of the `values` leaked into it. */
function failureOf(run: () => unknown, values: string[] = []) {
  let thrown: unknown;
  try {
    run();
  } catch (error) {
    thrown = error;
  }
  expect(thrown).toBeInstanceOf(ZodError);
  const text = JSON.stringify(thrown) + String(thrown);
  for (const value of values) expect(text).not.toContain(value);
  return [...new Set((thrown as ZodError).issues.map((issue) => issue.path.join('.')))].sort();
}

describe('loadRemindersConfig', () => {
  it('is undefined while no reminder setting is set, blank values counting as unset', () => {
    expect(loadRemindersConfig({})).toBeUndefined();
    expect(
      loadRemindersConfig({ VAPID_PUBLIC_KEY: '', BREVO_API_KEY: '  ', SENDER_NAME: 'Stamina' }),
    ).toBeUndefined();
  });

  it('reads the push channel when its three settings are valid', async () => {
    const keys = await generateVapidKeys();

    expect(
      loadRemindersConfig({
        VAPID_PUBLIC_KEY: keys.publicKey,
        VAPID_PRIVATE_KEY: keys.privateKey,
        VAPID_SUBJECT: 'mailto:ops@example.com',
      }),
    ).toEqual({
      push: { ...keys, subject: 'mailto:ops@example.com' },
    });
    expect(
      loadRemindersConfig({
        VAPID_PUBLIC_KEY: keys.publicKey,
        VAPID_PRIVATE_KEY: keys.privateKey,
        VAPID_SUBJECT: 'https://stamina-web.pages.dev',
      })?.push?.subject,
    ).toBe('https://stamina-web.pages.dev');
  });

  it('reads the email channel, naming the sender Stamina unless told otherwise', () => {
    expect(loadRemindersConfig(EMAIL)).toEqual({
      email: {
        apiKey: EMAIL.BREVO_API_KEY,
        senderEmail: 'hello@example.eu',
        senderName: 'Stamina',
      },
    });
    expect(loadRemindersConfig({ ...EMAIL, SENDER_NAME: 'Stamina Coach' })?.email?.senderName).toBe(
      'Stamina Coach',
    );
  });

  it('reads both channels independently', async () => {
    const keys = await generateVapidKeys();

    const config = loadRemindersConfig({
      ...EMAIL,
      VAPID_PUBLIC_KEY: keys.publicKey,
      VAPID_PRIVATE_KEY: keys.privateKey,
      VAPID_SUBJECT: 'mailto:ops@example.com',
    });

    expect(config?.push).toBeDefined();
    expect(config?.email).toBeDefined();
  });

  it('names the missing settings of a half-set push channel, never a value', async () => {
    const keys = await generateVapidKeys();

    expect(
      failureOf(() => loadRemindersConfig({ VAPID_PUBLIC_KEY: keys.publicKey }), [keys.publicKey]),
    ).toEqual(['VAPID_PRIVATE_KEY', 'VAPID_SUBJECT']);
    expect(
      failureOf(
        () => loadRemindersConfig({ VAPID_PRIVATE_KEY: keys.privateKey }),
        [keys.privateKey],
      ),
    ).toEqual(['VAPID_PUBLIC_KEY', 'VAPID_SUBJECT']);
    expect(
      failureOf(() => loadRemindersConfig({ VAPID_SUBJECT: 'mailto:ops@example.com' })),
    ).toEqual(['VAPID_PRIVATE_KEY', 'VAPID_PUBLIC_KEY']);
  });

  it('names the missing settings of a half-set email channel', () => {
    expect(
      failureOf(
        () => loadRemindersConfig({ BREVO_API_KEY: EMAIL.BREVO_API_KEY }),
        [EMAIL.BREVO_API_KEY],
      ),
    ).toEqual(['SENDER_EMAIL']);
    expect(failureOf(() => loadRemindersConfig({ SENDER_EMAIL: EMAIL.SENDER_EMAIL }))).toEqual([
      'BREVO_API_KEY',
    ]);
  });

  it.each([
    ['a public key that is not a point', 'VAPID_PUBLIC_KEY', 'AAAAAAAA'],
    ['a public key that is not base64url', 'VAPID_PUBLIC_KEY', 'not base64url at all!'],
    ['a private key of the wrong size', 'VAPID_PRIVATE_KEY', 'AAAAAAAA'],
    ['a private key that is not base64url', 'VAPID_PRIVATE_KEY', 'not base64url at all!'],
    ['a subject that is not mailto: or https:', 'VAPID_SUBJECT', 'http://example.com'],
    ['a subject that is plain text', 'VAPID_SUBJECT', 'the operator'],
  ])('rejects %s, naming only the setting', async (_label, setting, value) => {
    const keys = await generateVapidKeys();
    const env = {
      VAPID_PUBLIC_KEY: keys.publicKey,
      VAPID_PRIVATE_KEY: keys.privateKey,
      VAPID_SUBJECT: 'mailto:ops@example.com',
      [setting]: value,
    };

    expect(failureOf(() => loadRemindersConfig(env), [value])).toEqual([setting]);
  });

  it('rejects a sender address that is not an email address', () => {
    expect(
      failureOf(
        () => loadRemindersConfig({ ...EMAIL, SENDER_EMAIL: 'not an address' }),
        ['not an address'],
      ),
    ).toEqual(['SENDER_EMAIL']);
  });
});

describe('loadConfig: reminders', () => {
  it('has no reminders without settings, and carries the channels it was given', async () => {
    const keys = await generateVapidKeys();

    expect(loadConfig(CORE).reminders).toBeUndefined();
    expect(
      loadConfig({
        ...CORE,
        ...EMAIL,
        VAPID_PUBLIC_KEY: keys.publicKey,
        VAPID_PRIVATE_KEY: keys.privateKey,
        VAPID_SUBJECT: 'mailto:ops@example.com',
      }).reminders,
    ).toMatchObject({
      push: { publicKey: keys.publicKey },
      email: { senderEmail: EMAIL.SENDER_EMAIL },
    });
  });

  it('fails fast on a half-set group, naming the settings and no value', () => {
    expect(
      failureOf(
        () => loadConfig({ ...CORE, BREVO_API_KEY: EMAIL.BREVO_API_KEY }),
        [EMAIL.BREVO_API_KEY],
      ),
    ).toEqual(['SENDER_EMAIL']);
  });
});

describe('selecting the channels', () => {
  it('keeps a channel unavailable until its settings exist', async () => {
    const keys = await generateVapidKeys();

    expect(selectPushSender(undefined)).toBe(unavailablePushSender);
    expect(selectEmailSender(undefined)).toBe(unavailableEmailSender);
    expect(selectPushSender({ ...keys, subject: 'mailto:ops@example.com' }).available).toBe(true);
    expect(
      selectEmailSender({ apiKey: 'k', senderEmail: 'hello@example.eu', senderName: 'Stamina' })
        .available,
    ).toBe(true);
  });
});

describe('webOriginOf', () => {
  it('is the first plain http(s) origin of the CORS list, skipping wildcards', () => {
    expect(webOriginOf(['https://stamina-web.pages.dev'])).toBe('https://stamina-web.pages.dev');
    expect(webOriginOf(['https://*.stamina-web.pages.dev', 'https://app.example.eu/'])).toBe(
      'https://app.example.eu',
    );
    expect(webOriginOf(['http://127.0.0.1:5173', 'https://app.example.eu'])).toBe(
      'http://127.0.0.1:5173',
    );
  });

  it('is undefined when no entry names one origin', () => {
    expect(webOriginOf([])).toBeUndefined();
    expect(
      webOriginOf(['https://*.stamina-web.pages.dev', 'not a url', 'ftp://host']),
    ).toBeUndefined();
  });
});
