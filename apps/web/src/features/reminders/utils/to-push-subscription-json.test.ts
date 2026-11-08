import { describe, expect, it } from 'vitest';
import { FAKE_SUBSCRIPTION_JSON } from '../testing/make-device-host.ts';
import { toPushSubscriptionJson } from './to-push-subscription-json.ts';

const subscriptionOf = (json: unknown) => ({ toJSON: () => json });

describe('toPushSubscriptionJson', () => {
  it('keeps the endpoint and the two keys', () => {
    expect(toPushSubscriptionJson(subscriptionOf(FAKE_SUBSCRIPTION_JSON))).toEqual(
      FAKE_SUBSCRIPTION_JSON,
    );
  });

  it('drops what the server does not store', () => {
    const json = { ...FAKE_SUBSCRIPTION_JSON, expirationTime: null };

    expect(toPushSubscriptionJson(subscriptionOf(json))).toEqual(FAKE_SUBSCRIPTION_JSON);
  });

  it.each([
    [
      'an endpoint that is not https',
      { ...FAKE_SUBSCRIPTION_JSON, endpoint: 'http://fcm.googleapis.com/x' },
    ],
    ['no keys', { endpoint: FAKE_SUBSCRIPTION_JSON.endpoint }],
    [
      'a missing auth key',
      { ...FAKE_SUBSCRIPTION_JSON, keys: { p256dh: FAKE_SUBSCRIPTION_JSON.keys.p256dh } },
    ],
    ['nothing', undefined],
  ])('is null for %s', (_name, json) => {
    expect(toPushSubscriptionJson(subscriptionOf(json))).toBeNull();
  });
});
