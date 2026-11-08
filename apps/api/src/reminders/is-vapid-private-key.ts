import { fromBase64Url } from '../crypto/index.ts';
import { VAPID_PRIVATE_KEY_BYTES } from './config.ts';

/** Whether `value` is the base64url of a 32-byte P-256 private scalar. Never throws and never reports the value. */
export function isVapidPrivateKey(value: string): boolean {
  return fromBase64Url(value)?.length === VAPID_PRIVATE_KEY_BYTES;
}
