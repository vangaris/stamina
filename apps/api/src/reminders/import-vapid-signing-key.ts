import { ECDSA_P256, P256_COORDINATE_BYTES, P256_POINT_BYTES } from './config.ts';
import { fromBase64Url, toBase64Url } from '../crypto/index.ts';
import type { WebCryptoKey } from './types.ts';

/**
 * The ECDSA P-256 signing key of a VAPID key pair as Web Crypto holds it. The private key is the
 * 32-byte scalar `d`, the public key the 65-byte point (`0x04 || x || y`); both base64url, the
 * format `scripts/ops/vapid-keys.mjs` prints (and `web-push generate-vapid-keys`). Web Crypto
 * imports a raw scalar only inside a JWK, which also wants the point's two coordinates.
 */
export function importVapidSigningKey(
  publicKey: string,
  privateKey: string,
): Promise<WebCryptoKey> {
  const point = fromBase64Url(publicKey);
  if (point?.length !== P256_POINT_BYTES) {
    throw new Error('the VAPID public key must be a 65-byte uncompressed point');
  }
  const x = point.subarray(1, 1 + P256_COORDINATE_BYTES);
  const y = point.subarray(1 + P256_COORDINATE_BYTES);
  return crypto.subtle.importKey(
    'jwk',
    { kty: 'EC', crv: ECDSA_P256.namedCurve, x: toBase64Url(x), y: toBase64Url(y), d: privateKey },
    ECDSA_P256,
    false,
    ['sign'],
  );
}
