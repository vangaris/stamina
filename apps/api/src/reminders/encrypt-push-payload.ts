import { concatBytes } from './concat-bytes.ts';
import {
  AES_GCM,
  BITS_PER_BYTE,
  CONTENT_KEY_BYTES,
  CONTENT_KEY_INFO_LABEL,
  CONTENT_NONCE_BYTES,
  CONTENT_NONCE_INFO_LABEL,
  ECDH_P256,
  ECDH_SECRET_BYTES,
  KEY_INFO_LABEL,
  NUL_BYTE,
  PUSH_PADDING_DELIMITER,
  PUSH_RECORD_SIZE,
  PUSH_RECORD_SIZE_BYTES,
  PUSH_SALT_BYTES,
} from './config.ts';
import { deriveHkdfBytes } from './derive-hkdf-bytes.ts';
import type { Bytes, PushEncryptionInput } from './types.ts';
import { utf8Bytes } from './utf8-bytes.ts';

/** A fresh ECDH key pair for one message; the private key is not extractable. */
async function generateSenderKeys(): Promise<NonNullable<PushEncryptionInput['senderKeys']>> {
  const pair = await crypto.subtle.generateKey(ECDH_P256, true, ['deriveBits']);
  return {
    privateKey: pair.privateKey,
    publicKey: new Uint8Array(await crypto.subtle.exportKey('raw', pair.publicKey)),
  };
}

/**
 * Seals one Web Push message as the request body of the push service (RFC 8291, `aes128gcm`):
 * ECDH between a message key pair and the browser's key, mixed with the subscription's auth secret
 * through HKDF into a content key and nonce, then one AES-128-GCM record behind the RFC 8188
 * header (salt, record size, the message public key). Only the browser can open it.
 */
export async function encryptPushPayload({
  payload,
  userAgentPublicKey,
  authSecret,
  salt = crypto.getRandomValues(new Uint8Array(PUSH_SALT_BYTES)),
  senderKeys,
}: PushEncryptionInput): Promise<Bytes> {
  const sender = senderKeys ?? (await generateSenderKeys());
  const userAgentKey = await crypto.subtle.importKey(
    'raw',
    userAgentPublicKey,
    ECDH_P256,
    false,
    [],
  );
  const sharedSecret = new Uint8Array(
    await crypto.subtle.deriveBits(
      { name: ECDH_P256.name, public: userAgentKey },
      sender.privateKey,
      ECDH_SECRET_BYTES * BITS_PER_BYTE,
    ),
  );
  const keyMaterial = await deriveHkdfBytes({
    secret: sharedSecret,
    salt: authSecret,
    info: concatBytes(utf8Bytes(KEY_INFO_LABEL), [NUL_BYTE], userAgentPublicKey, sender.publicKey),
    length: ECDH_SECRET_BYTES,
  });
  const contentKey = await deriveHkdfBytes({
    secret: keyMaterial,
    salt,
    info: concatBytes(utf8Bytes(CONTENT_KEY_INFO_LABEL), [NUL_BYTE]),
    length: CONTENT_KEY_BYTES,
  });
  const nonce = await deriveHkdfBytes({
    secret: keyMaterial,
    salt,
    info: concatBytes(utf8Bytes(CONTENT_NONCE_INFO_LABEL), [NUL_BYTE]),
    length: CONTENT_NONCE_BYTES,
  });
  const sealed = new Uint8Array(
    await crypto.subtle.encrypt(
      { name: AES_GCM, iv: nonce },
      await crypto.subtle.importKey('raw', contentKey, AES_GCM, false, ['encrypt']),
      concatBytes(payload, [PUSH_PADDING_DELIMITER]),
    ),
  );

  const recordSize = new Uint8Array(PUSH_RECORD_SIZE_BYTES);
  new DataView(recordSize.buffer).setUint32(0, PUSH_RECORD_SIZE);
  return concatBytes(salt, recordSize, [sender.publicKey.length], sender.publicKey, sealed);
}
