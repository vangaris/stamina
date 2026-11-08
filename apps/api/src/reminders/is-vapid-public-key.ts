import { fromBase64Url } from '../crypto/index.ts';
import { P256_POINT_BYTES, P256_POINT_PREFIX } from './config.ts';

/** Whether `value` is the base64url of an uncompressed P-256 point (65 bytes, first byte `0x04`). Never throws. */
export function isVapidPublicKey(value: string): boolean {
  const bytes = fromBase64Url(value);
  return bytes?.length === P256_POINT_BYTES && bytes[0] === P256_POINT_PREFIX;
}
