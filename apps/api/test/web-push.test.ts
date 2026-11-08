import { describe, expect, it } from 'vitest';
import { toBase64Url } from '../src/crypto/index.ts';
import { VAPID_TOKEN_TTL_SECONDS } from '../src/reminders/config.ts';
import {
  PushOutcome,
  createVapidAuthorization,
  createWebPushSender,
  encryptPushPayload,
  importVapidSigningKey,
  type PushMessage,
  type PushTarget,
} from '../src/reminders/index.ts';
import {
  RFC_8291_EXAMPLE,
  bytesOf,
  decryptPushPayload,
  generateBrowserSubscription,
  generateVapidKeys,
  importEcdhPrivateKey,
} from './support/web-push-fixtures.ts';

const MESSAGE: PushMessage = {
  title: 'Time for your daily Check-in',
  body: 'It takes a minute.',
  url: '/today',
};
const SUBJECT = 'mailto:ops@example.com';
const ENDPOINT = 'https://fcm.googleapis.com/send/abc123';
const NOW = new Date('2026-11-08T07:00:00Z');

const utf8 = (value: string) => new Uint8Array(new TextEncoder().encode(value));
const decode = (value: string) => new TextDecoder().decode(bytesOf(value));

describe('push message encryption (RFC 8291, aes128gcm)', () => {
  it('reproduces the example of Appendix A byte for byte', async () => {
    const example = RFC_8291_EXAMPLE;
    const senderPublic = bytesOf(example.applicationServerPublicKey);

    const body = await encryptPushPayload({
      payload: utf8(example.plaintext),
      userAgentPublicKey: bytesOf(example.userAgentPublicKey),
      authSecret: bytesOf(example.authSecret),
      salt: bytesOf(example.salt),
      senderKeys: {
        privateKey: await importEcdhPrivateKey(
          bytesOf(example.applicationServerPrivateKey),
          senderPublic,
        ),
        publicKey: senderPublic,
      },
    });

    expect(toBase64Url(body)).toBe(example.encryptedMessage);
  });

  it('opens with the browser key of the example, which checks the decrypting side too', async () => {
    const example = RFC_8291_EXAMPLE;
    const userAgentPublicKey = bytesOf(example.userAgentPublicKey);

    const plaintext = await decryptPushPayload({
      body: bytesOf(example.encryptedMessage),
      userAgentPrivateKey: await importEcdhPrivateKey(
        bytesOf(example.userAgentPrivateKey),
        userAgentPublicKey,
      ),
      userAgentPublicKey,
      authSecret: bytesOf(example.authSecret),
    });

    expect(plaintext).toBe(example.plaintext);
  });

  it('seals for one subscription with a fresh salt and key each time, and only its browser can open it', async () => {
    const browser = await generateBrowserSubscription();
    const stranger = await generateBrowserSubscription();
    const payload = utf8(JSON.stringify(MESSAGE));
    const seal = () =>
      encryptPushPayload({
        payload,
        userAgentPublicKey: browser.publicKey,
        authSecret: browser.authSecret,
      });

    const first = await seal();
    const second = await seal();

    expect(toBase64Url(first)).not.toBe(toBase64Url(second));
    const open = (body: Uint8Array<ArrayBuffer>, who: typeof browser) =>
      decryptPushPayload({
        body,
        userAgentPrivateKey: who.privateKey,
        userAgentPublicKey: who.publicKey,
        authSecret: who.authSecret,
      });
    expect(JSON.parse(await open(first, browser))).toEqual(MESSAGE);
    expect(JSON.parse(await open(second, browser))).toEqual(MESSAGE);
    await expect(open(first, stranger)).rejects.toThrow();
  });

  it('writes the RFC 8188 header: the salt, a 4096-byte record size and the 65-byte message key', async () => {
    const browser = await generateBrowserSubscription();

    const body = await encryptPushPayload({
      payload: utf8('x'),
      userAgentPublicKey: browser.publicKey,
      authSecret: browser.authSecret,
    });

    expect(new DataView(body.buffer).getUint32(16)).toBe(4096);
    expect(body[20]).toBe(65);
    expect(body[21]).toBe(0x04);
    // header (16 + 4 + 1 + 65), the message, the delimiter and the 16-byte tag
    expect(body.length).toBe(86 + 1 + 1 + 16);
  });
});

describe('VAPID authorization (RFC 8292)', () => {
  it('signs an ES256 token for the push service that the public key verifies', async () => {
    const { publicKey, privateKey } = await generateVapidKeys();
    const signingKey = await importVapidSigningKey(publicKey, privateKey);

    const header = await createVapidAuthorization({
      audience: 'https://fcm.googleapis.com',
      subject: SUBJECT,
      publicKey,
      signingKey,
      now: NOW,
    });

    const match = /^vapid t=([\w-]+)\.([\w-]+)\.([\w-]+), k=([\w-]+)$/.exec(header);
    expect(match).not.toBeNull();
    const [, tokenHeader, claims, signature, key] = match as unknown as [
      string,
      string,
      string,
      string,
      string,
    ];
    expect(key).toBe(publicKey);
    expect(JSON.parse(decode(tokenHeader))).toEqual({ typ: 'JWT', alg: 'ES256' });
    expect(JSON.parse(decode(claims))).toEqual({
      aud: 'https://fcm.googleapis.com',
      exp: Math.floor(NOW.getTime() / 1000) + VAPID_TOKEN_TTL_SECONDS,
      sub: SUBJECT,
    });
    expect(VAPID_TOKEN_TTL_SECONDS).toBeLessThanOrEqual(24 * 60 * 60);

    const verifyKey = await crypto.subtle.importKey(
      'raw',
      bytesOf(publicKey),
      { name: 'ECDSA', namedCurve: 'P-256' },
      false,
      ['verify'],
    );
    const verify = (signed: string) =>
      crypto.subtle.verify(
        { name: 'ECDSA', hash: 'SHA-256' },
        verifyKey,
        bytesOf(signature),
        utf8(signed),
      );
    expect(bytesOf(signature)).toHaveLength(64);
    expect(await verify(`${tokenHeader}.${claims}`)).toBe(true);
    expect(await verify(`${tokenHeader}.${toBase64Url(utf8('{"aud":"https://evil.test"}'))}`)).toBe(
      false,
    );
  });

  it('refuses a public key that is not a 65-byte point', () => {
    expect(() => importVapidSigningKey(toBase64Url(new Uint8Array(33)), 'AAAA')).toThrow(/65-byte/);
  });
});

describe('createWebPushSender', () => {
  interface Call {
    url: string;
    init: RequestInit;
  }

  /** A `fetch` that records its calls and answers with `answer`. */
  function stubFetch(answer: number | Error) {
    const calls: Call[] = [];
    const fetch: typeof globalThis.fetch = async (input, init) => {
      calls.push({ url: String(input), init: init ?? {} });
      if (answer instanceof Error) throw answer;
      return new Response(null, { status: answer });
    };
    return { calls, fetch };
  }

  async function setup(answer: number | Error = 201) {
    const vapid = await generateVapidKeys();
    const browser = await generateBrowserSubscription();
    const stub = stubFetch(answer);
    const sender = createWebPushSender({
      ...vapid,
      subject: SUBJECT,
      fetch: stub.fetch,
      now: () => NOW,
    });
    const target: PushTarget = {
      endpoint: ENDPOINT,
      p256dh: browser.keys.p256dh,
      auth: browser.keys.auth,
    };
    return { vapid, browser, stub, sender, target };
  }

  it('posts one encrypted message with a VAPID header, a TTL and an urgency', async () => {
    const { vapid, browser, stub, sender, target } = await setup();

    const outcome = await sender.send(target, MESSAGE);

    expect(outcome).toBe(PushOutcome.Sent);
    expect(sender.available).toBe(true);
    expect(stub.calls).toHaveLength(1);
    const [{ url, init }] = stub.calls as [Call];
    const headers = init.headers as Record<string, string>;
    expect(url).toBe(ENDPOINT);
    expect(init.method).toBe('POST');
    expect(init.redirect).toBe('manual');
    expect(headers['content-encoding']).toBe('aes128gcm');
    expect(headers['content-type']).toBe('application/octet-stream');
    expect(headers.ttl).toBe('7200');
    expect(headers.urgency).toBe('normal');
    expect(headers.authorization).toMatch(/^vapid t=[\w-]+\.[\w-]+\.[\w-]+, k=/);
    expect(headers.authorization?.endsWith(`k=${vapid.publicKey}`)).toBe(true);
    const claims = JSON.parse(decode(headers.authorization!.split('.')[1]!));
    expect(claims).toMatchObject({ aud: 'https://fcm.googleapis.com', sub: SUBJECT });

    const sent = await decryptPushPayload({
      body: init.body as Uint8Array<ArrayBuffer>,
      userAgentPrivateKey: browser.privateKey,
      userAgentPublicKey: browser.publicKey,
      authSecret: browser.authSecret,
    });
    expect(JSON.parse(sent)).toEqual(MESSAGE);
  });

  it.each([
    [200, PushOutcome.Sent],
    [201, PushOutcome.Sent],
    [404, PushOutcome.Gone],
    [410, PushOutcome.Gone],
    [400, PushOutcome.Failed],
    [401, PushOutcome.Failed],
    [403, PushOutcome.Failed],
    [413, PushOutcome.Failed],
    [429, PushOutcome.Failed],
    [500, PushOutcome.Failed],
    [503, PushOutcome.Failed],
    [301, PushOutcome.Failed],
    [302, PushOutcome.Failed],
    [307, PushOutcome.Failed],
    [308, PushOutcome.Failed],
  ])('maps the push service answer %i to %s', async (status, expected) => {
    const { sender, target } = await setup(status);

    expect(await sender.send(target, MESSAGE)).toBe(expected);
  });

  it('is Failed, never a throw, when the network fails', async () => {
    const { sender, target } = await setup(new Error('connection reset'));

    expect(await sender.send(target, MESSAGE)).toBe(PushOutcome.Failed);
  });

  it('is Failed without calling the push service when the subscription keys are unusable', async () => {
    const { stub, sender, target } = await setup();

    for (const keys of [
      { p256dh: 'AAAA', auth: target.auth },
      { p256dh: target.p256dh, auth: 'a' },
      { p256dh: '!!!', auth: target.auth },
    ]) {
      const outcome = await sender.send({ endpoint: target.endpoint, ...keys }, MESSAGE);
      expect(outcome).toBe(PushOutcome.Failed);
    }
    expect(stub.calls).toEqual([]);
  });

  it('never calls a host that is not a push service', async () => {
    const { stub, sender, target } = await setup();

    for (const endpoint of [
      'https://127.0.0.1/x',
      'https://localhost/x',
      'https://evil.example/x',
      'https://u:p@fcm.googleapis.com/x',
      'https://fcm.googleapis.com.evil.example/x',
      'http://fcm.googleapis.com/x',
    ]) {
      expect(await sender.send({ ...target, endpoint }, MESSAGE), endpoint).toBe(
        PushOutcome.Failed,
      );
    }
    expect(stub.calls).toEqual([]);
  });
});
