const BASE64_BLOCK = 4;

/**
 * Decodes a base64url string (the server's VAPID public key) into the bytes
 * `PushManager.subscribe` takes as `applicationServerKey`. Throws on text that is not base64url.
 */
export function urlBase64ToUint8Array(base64Url: string): Uint8Array<ArrayBuffer> {
  const padded = base64Url.padEnd(
    base64Url.length + ((BASE64_BLOCK - (base64Url.length % BASE64_BLOCK)) % BASE64_BLOCK),
    '=',
  );
  const binary = atob(padded.replaceAll('-', '+').replaceAll('_', '/'));
  return Uint8Array.from(binary, (character) => character.charCodeAt(0));
}
