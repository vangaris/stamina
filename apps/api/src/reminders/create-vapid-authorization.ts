import { toBase64Url } from '../crypto/index.ts';
import {
  ECDSA_SHA256,
  MS_PER_SECOND,
  VAPID_AUTH_SCHEME,
  VAPID_TOKEN_ALGORITHM,
  VAPID_TOKEN_TTL_SECONDS,
  VAPID_TOKEN_TYPE,
} from './config.ts';
import { VapidTokenField } from './enums/vapid-token-field.ts';
import type { VapidAuthorizationInput } from './types.ts';
import { utf8Bytes } from './utf8-bytes.ts';

const encodePart = (part: object) => toBase64Url(utf8Bytes(JSON.stringify(part)));

/**
 * The `Authorization` header value that proves to a push service which application server sends
 * (RFC 8292): `vapid t=<ES256 JWT>, k=<public key>`. The token names the push service's origin,
 * the operator's contact and an expiry; its signature is the raw `r || s` of ECDSA P-256 over
 * `<header>.<claims>`, which is what Web Crypto produces and a JWS wants.
 */
export async function createVapidAuthorization({
  audience,
  subject,
  publicKey,
  signingKey,
  now,
}: VapidAuthorizationInput): Promise<string> {
  const header = {
    [VapidTokenField.Type]: VAPID_TOKEN_TYPE,
    [VapidTokenField.Algorithm]: VAPID_TOKEN_ALGORITHM,
  };
  const claims = {
    [VapidTokenField.Audience]: audience,
    [VapidTokenField.Expiry]: Math.floor(now.getTime() / MS_PER_SECOND) + VAPID_TOKEN_TTL_SECONDS,
    [VapidTokenField.Subject]: subject,
  };
  const signingInput = `${encodePart(header)}.${encodePart(claims)}`;
  const signature = new Uint8Array(
    await crypto.subtle.sign(ECDSA_SHA256, signingKey, utf8Bytes(signingInput)),
  );
  return `${VAPID_AUTH_SCHEME} t=${signingInput}.${toBase64Url(signature)}, k=${publicKey}`;
}
