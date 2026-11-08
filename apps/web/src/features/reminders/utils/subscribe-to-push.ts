import type { PushSubscriptionJson } from '@stamina/contracts';
import { PUSH_USER_VISIBLE_ONLY } from '../config.ts';
import type { SubscribeToPushOptions } from '../types.ts';
import { toPushSubscriptionJson } from './to-push-subscription-json.ts';
import { urlBase64ToUint8Array } from './url-base64-to-uint8-array.ts';

/**
 * Subscribes this phone to push with the server's public key, through the app's registered service worker,
 * and returns the subscription in the shape the server stores. Notification permission must
 * already be granted (see `requestNotificationPermission`). Null for every failure (no registered
 * service worker, a key that does not decode, the push service refusing, a subscription the server would
 * refuse): the reminder then goes by email.
 */
export async function subscribeToPush({
  host,
  vapidPublicKey,
}: SubscribeToPushOptions): Promise<PushSubscriptionJson | null> {
  const { serviceWorker } = host.navigator;
  if (!serviceWorker) return null;
  try {
    // `ready` never settles when no worker is registered (dev builds, a blocked registration),
    // which would leave the button on "Saving" for good: ask for the registration instead.
    const registration = await serviceWorker.getRegistration();
    if (!registration) return null;
    const subscription = await registration.pushManager.subscribe({
      userVisibleOnly: PUSH_USER_VISIBLE_ONLY,
      applicationServerKey: urlBase64ToUint8Array(vapidPublicKey),
    });
    return toPushSubscriptionJson(subscription);
  } catch {
    return null;
  }
}
