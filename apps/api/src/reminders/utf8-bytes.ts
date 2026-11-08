import type { Bytes } from './types.ts';

const encoder = new TextEncoder();

/** The UTF-8 bytes of `text`. */
export function utf8Bytes(text: string): Bytes {
  return new Uint8Array(encoder.encode(text));
}
