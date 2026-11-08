import { describe, expect, it } from 'vitest';
import { FAKE_SUBSCRIPTION_JSON, makeDeviceHost } from '../testing/make-device-host.ts';
import { subscribeToPush } from './subscribe-to-push.ts';
import { urlBase64ToUint8Array } from './url-base64-to-uint8-array.ts';

const KEY =
  'BEl62iUYgUivxIkv69yViEuiBIa-Ib9-SkvMeAtA3LFgDzkrxZJjSgSnfckjBJuBkr3qBUYIHBQFLXYp5Nksh8U';

describe('subscribeToPush', () => {
  it('subscribes with the decoded key, visible notifications only, and returns the subscription JSON', async () => {
    const { host, calls } = makeDeviceHost();

    const result = await subscribeToPush({ host, vapidPublicKey: KEY });

    expect(result).toEqual(FAKE_SUBSCRIPTION_JSON);
    expect(calls.subscribed).toEqual([
      { userVisibleOnly: true, applicationServerKey: urlBase64ToUint8Array(KEY) },
    ]);
  });

  it('is null without a service worker', async () => {
    const { host } = makeDeviceHost({ serviceWorker: false });

    expect(await subscribeToPush({ host, vapidPublicKey: KEY })).toBeNull();
  });

  it('is null, and does not wait, when no service worker is registered', async () => {
    const { host, calls } = makeDeviceHost({ registered: false });

    expect(await subscribeToPush({ host, vapidPublicKey: KEY })).toBeNull();
    expect(calls.subscribed).toEqual([]);
  });

  it('is null when the push service refuses', async () => {
    const { host } = makeDeviceHost({ subscribeFails: true });

    expect(await subscribeToPush({ host, vapidPublicKey: KEY })).toBeNull();
  });

  it('is null for a key that does not decode, without asking the push service', async () => {
    const { host, calls } = makeDeviceHost();

    expect(await subscribeToPush({ host, vapidPublicKey: 'not base64!' })).toBeNull();
    expect(calls.subscribed).toEqual([]);
  });
});
