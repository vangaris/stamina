import { describe, expect, it } from 'vitest';
import { makeDeviceHost } from '../testing/make-device-host.ts';
import { findPushSubscription } from './find-push-subscription.ts';

describe('findPushSubscription', () => {
  it('finds the subscription this browser holds', async () => {
    const { host } = makeDeviceHost({ subscribed: true });

    expect(await findPushSubscription({ host })).not.toBeNull();
  });

  it('is null when the browser holds none', async () => {
    const { host } = makeDeviceHost();

    expect(await findPushSubscription({ host })).toBeNull();
  });

  it('is null without a service worker', async () => {
    const { host } = makeDeviceHost({ serviceWorker: false });

    expect(await findPushSubscription({ host })).toBeNull();
  });

  it('is null, and does not wait, when no worker is registered', async () => {
    const { host } = makeDeviceHost({ registered: false });

    expect(await findPushSubscription({ host })).toBeNull();
  });

  it('is null when the browser fails to answer', async () => {
    const { host } = makeDeviceHost();
    host.navigator.serviceWorker = {
      getRegistration: () => Promise.reject(new Error('no answer')),
    };

    expect(await findPushSubscription({ host })).toBeNull();
  });
});
