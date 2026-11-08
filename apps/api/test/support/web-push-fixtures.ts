import type { webcrypto } from 'node:crypto';
import { fromBase64Url, toBase64Url } from '../../src/crypto/index.ts';

type Bytes = Uint8Array<ArrayBuffer>;
type CryptoKey = webcrypto.CryptoKey;

const ECDH = { name: 'ECDH', namedCurve: 'P-256' } as const;
const text = (value: string): Bytes => new Uint8Array(new TextEncoder().encode(value));

/** The bytes of a base64url string; a test's own constants are always valid. */
export function bytesOf(value: string): Bytes {
  const bytes = fromBase64Url(value);
  if (bytes === undefined) throw new Error('not base64url');
  return bytes;
}

function concat(...parts: ArrayLike<number>[]): Bytes {
  const joined = new Uint8Array(parts.reduce((length, part) => length + part.length, 0));
  let offset = 0;
  for (const part of parts) {
    joined.set(part, offset);
    offset += part.length;
  }
  return joined;
}

/** A VAPID key pair in the format `scripts/ops/vapid-keys.mjs` prints: base64url point and scalar. */
export async function generateVapidKeys() {
  const pair = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, [
    'sign',
    'verify',
  ]);
  const { d } = await crypto.subtle.exportKey('jwk', pair.privateKey);
  if (d === undefined) throw new Error('no private scalar');
  const point = new Uint8Array(await crypto.subtle.exportKey('raw', pair.publicKey));
  return { publicKey: toBase64Url(point), privateKey: d };
}

/** An ECDH P-256 private key from its 32-byte scalar and its public point (Web Crypto wants a JWK). */
export function importEcdhPrivateKey(scalar: Bytes, point: Bytes): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    'jwk',
    {
      kty: 'EC',
      crv: 'P-256',
      d: toBase64Url(scalar),
      x: toBase64Url(point.subarray(1, 33)),
      y: toBase64Url(point.subarray(33)),
    },
    ECDH,
    false,
    ['deriveBits'],
  );
}

/** A browser's side of a push subscription: its key pair and secret, and the JSON the API stores. */
export async function generateBrowserSubscription() {
  const pair = await crypto.subtle.generateKey(ECDH, true, ['deriveBits']);
  const publicKey = new Uint8Array(await crypto.subtle.exportKey('raw', pair.publicKey));
  const authSecret = crypto.getRandomValues(new Uint8Array(16));
  return {
    privateKey: pair.privateKey,
    publicKey,
    authSecret,
    keys: { p256dh: toBase64Url(publicKey), auth: toBase64Url(authSecret) },
  };
}

async function hkdf(secret: Bytes, salt: Bytes, info: Bytes, length: number): Promise<Bytes> {
  const key = await crypto.subtle.importKey('raw', secret, 'HKDF', false, ['deriveBits']);
  return new Uint8Array(
    await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, key, length * 8),
  );
}

/**
 * The browser's side of RFC 8291: opens a push request body with the subscription's private key
 * and auth secret and returns the message text. Written from the RFC, independent of the code
 * under test.
 */
export async function decryptPushPayload(input: {
  body: Bytes;
  userAgentPrivateKey: CryptoKey;
  userAgentPublicKey: Bytes;
  authSecret: Bytes;
}): Promise<string> {
  const { body, userAgentPrivateKey, userAgentPublicKey, authSecret } = input;
  const salt = body.slice(0, 16);
  const idLength = body[20] ?? 0;
  const senderPublic = body.slice(21, 21 + idLength);
  const sealed = body.slice(21 + idLength);
  const senderKey = await crypto.subtle.importKey('raw', senderPublic, ECDH, false, []);
  const shared = new Uint8Array(
    await crypto.subtle.deriveBits({ name: 'ECDH', public: senderKey }, userAgentPrivateKey, 256),
  );
  const keyMaterial = await hkdf(
    shared,
    authSecret,
    concat(text('WebPush: info'), [0], userAgentPublicKey, senderPublic),
    32,
  );
  const contentKey = await hkdf(
    keyMaterial,
    salt,
    concat(text('Content-Encoding: aes128gcm'), [0]),
    16,
  );
  const nonce = await hkdf(keyMaterial, salt, concat(text('Content-Encoding: nonce'), [0]), 12);
  const record = new Uint8Array(
    await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: nonce },
      await crypto.subtle.importKey('raw', contentKey, 'AES-GCM', false, ['decrypt']),
      sealed,
    ),
  );
  let end = record.length;
  while (end > 0 && record[end - 1] === 0) end -= 1;
  if (record[end - 1] !== 2) throw new Error('the padding delimiter is not 0x02');
  return new TextDecoder().decode(record.slice(0, end - 1));
}

/** The example of RFC 8291 Appendix A (section 5 gives the encrypted message), base64url. */
export const RFC_8291_EXAMPLE = {
  plaintext: 'When I grow up, I want to be a watermelon',
  authSecret: 'BTBZMqHH6r4Tts7J_aSIgg',
  salt: 'DGv6ra1nlYgDCS1FRnbzlw',
  userAgentPublicKey:
    'BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4',
  userAgentPrivateKey: 'q1dXpw3UpT5VOmu_cf_v6ih07Aems3njxI-JWgLcM94',
  applicationServerPublicKey:
    'BP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A8',
  applicationServerPrivateKey: 'yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw',
  encryptedMessage:
    'DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27ml' +
    'mlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A_yl95bQpu6cVPT' +
    'pK4Mqgkf1CXztLVBSt2Ks3oZwbuwXPXLWyouBWLVWGNWQexSgSxsj_Qulcy4a-fN',
} as const;
