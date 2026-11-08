import { describe, expect, it } from 'vitest';
import { makeDeviceHost } from '../testing/make-device-host.ts';
import { findPushSubscription } from './find-push-subscription.ts';
import { unsubscribeFromPush } from './unsubscribe-from-push.ts';

describe('unsubscribeFromPush', () => {
  it('ends the browser subscription', async () => {
    const { host, calls } = makeDeviceHost({ subscribed: true });

    expect(await unsubscribeFromPush({ host })).toBe(true);
    expect(calls.unsubscribed).toBe(1);
    expect(await findPushSubscription({ host })).toBeNull();
  });

  it('does nothing when the browser holds no subscription', async () => {
    const { host, calls } = makeDeviceHost();

    expect(await unsubscribeFromPush({ host })).toBe(false);
    expect(calls.unsubscribed).toBe(0);
  });

  it('does nothing without a service worker', async () => {
    const { host } = makeDeviceHost({ serviceWorker: false });

    expect(await unsubscribeFromPush({ host })).toBe(false);
  });

  it('resolves false, and does not throw, when the browser refuses', async () => {
    const { host } = makeDeviceHost({ subscribed: true, unsubscribeFails: true });

    expect(await unsubscribeFromPush({ host })).toBe(false);
  });
});
