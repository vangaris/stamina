import { describe, expect, it } from 'vitest';
import { urlBase64ToUint8Array } from './url-base64-to-uint8-array.ts';

describe('urlBase64ToUint8Array', () => {
  it('decodes base64url without padding', () => {
    // "hello" is aGVsbG8 once the padding is dropped.
    expect([...urlBase64ToUint8Array('aGVsbG8')]).toEqual([104, 101, 108, 108, 111]);
  });

  it('reads the url-safe alphabet: - for + and _ for /', () => {
    // 0xfb 0xff 0xbe is "+/++" in base64 and "-_--" in base64url.
    expect([...urlBase64ToUint8Array('-_--')]).toEqual([0xfb, 0xff, 0xbe]);
  });

  it('decodes a 65-byte VAPID public key', () => {
    const key =
      'BEl62iUYgUivxIkv69yViEuiBIa-Ib9-SkvMeAtA3LFgDzkrxZJjSgSnfckjBJuBkr3qBUYIHBQFLXYp5Nksh8U';

    const bytes = urlBase64ToUint8Array(key);

    expect(bytes).toHaveLength(65);
    expect(bytes[0]).toBe(0x04);
  });

  it('decodes nothing to nothing', () => {
    expect(urlBase64ToUint8Array('')).toHaveLength(0);
  });

  it('throws on text that is not base64url', () => {
    expect(() => urlBase64ToUint8Array('not base64!')).toThrow();
  });
});
