import { describe, expect, it } from 'vitest';
import { isPushServiceEndpoint } from './is-push-service-endpoint.ts';

describe('isPushServiceEndpoint', () => {
  it('accepts the four push services and their subdomains', () => {
    for (const url of [
      'https://fcm.googleapis.com/fcm/send/abc',
      'https://updates.push.services.mozilla.com/wpush/v2/abc',
      'https://web.push.apple.com/abc',
      'https://wns2-par02p.notify.windows.com/w/?token=abc',
      'https://fcm.googleapis.com:443/fcm/send/abc',
    ]) {
      expect(isPushServiceEndpoint(url), url).toBe(true);
    }
  });

  it('refuses other hosts, look-alikes, IP addresses and local names', () => {
    for (const url of [
      'https://evil.example/x',
      'https://fcm.googleapis.com.evil.example/x',
      'https://evilfcm.googleapis.com.example/x',
      'https://notpush.apple.com.evil.example/x',
      'https://127.0.0.1/x',
      'https://[::1]/x',
      'https://localhost/x',
    ]) {
      expect(isPushServiceEndpoint(url), url).toBe(false);
    }
  });

  it('refuses a user name, a password, another port, another protocol and a non-URL', () => {
    for (const url of [
      'https://u:p@fcm.googleapis.com/x',
      'https://u@fcm.googleapis.com/x',
      'https://fcm.googleapis.com:8443/x',
      'http://fcm.googleapis.com/x',
      'not a url',
      '',
    ]) {
      expect(isPushServiceEndpoint(url), url).toBe(false);
    }
  });
});
