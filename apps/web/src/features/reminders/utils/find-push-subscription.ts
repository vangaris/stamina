import type { PushHostOptions, PushSubscriptionLike } from '../types.ts';

/**
 * This browser's own push subscription for the app, or null when it has none: no service worker
 * support, no worker registered, nothing subscribed, or the browser failing to answer. Never
 * waits for a worker to appear, so it cannot hang.
 */
export async function findPushSubscription({
  host,
}: PushHostOptions): Promise<PushSubscriptionLike | null> {
  const { serviceWorker } = host.navigator;
  if (!serviceWorker) return null;
  try {
    const registration = await serviceWorker.getRegistration();
    return (await registration?.pushManager.getSubscription()) ?? null;
  } catch {
    return null;
  }
}
