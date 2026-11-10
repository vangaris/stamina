import { INVITE_CODE_ALPHABET, INVITE_CODE_LENGTH } from '@stamina/domain';

/** Largest multiple of the alphabet size that fits in a byte: bytes at or above it are redrawn, so no character is likelier than another. */
const UNBIASED_BYTE_LIMIT = 256 - (256 % INVITE_CODE_ALPHABET.length);

/**
 * A random code in canonical form: `INVITE_CODE_LENGTH` characters from `INVITE_CODE_ALPHABET`.
 * Web Crypto only: the Worker has no Node compatibility flag, so `node:crypto` cannot be imported here.
 */
export function generateInviteCode(): string {
  let code = '';
  while (code.length < INVITE_CODE_LENGTH) {
    for (const byte of crypto.getRandomValues(new Uint8Array(INVITE_CODE_LENGTH))) {
      if (byte < UNBIASED_BYTE_LIMIT && code.length < INVITE_CODE_LENGTH) {
        code += INVITE_CODE_ALPHABET[byte % INVITE_CODE_ALPHABET.length];
      }
    }
  }
  return code;
}
