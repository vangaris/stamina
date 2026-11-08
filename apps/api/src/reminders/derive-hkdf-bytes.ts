import { BITS_PER_BYTE, HKDF_SHA256 } from './config.ts';
import type { Bytes, HkdfInput } from './types.ts';

/** HKDF with SHA-256 (RFC 5869): extract with `salt`, expand with `info`, `length` bytes out. */
export async function deriveHkdfBytes({ secret, salt, info, length }: HkdfInput): Promise<Bytes> {
  const key = await crypto.subtle.importKey('raw', secret, HKDF_SHA256.name, false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    { ...HKDF_SHA256, salt, info },
    key,
    length * BITS_PER_BYTE,
  );
  return new Uint8Array(bits);
}
