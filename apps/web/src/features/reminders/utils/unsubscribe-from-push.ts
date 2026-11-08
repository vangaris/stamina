import type { PushHostOptions } from '../types.ts';
import { findPushSubscription } from './find-push-subscription.ts';

/**
 * Ends this browser's push subscription, so a phone handed to someone else stops receiving the
 * reminder. Best effort: resolves whether a subscription was ended, and never rejects.
 */
export async function unsubscribeFromPush({ host }: PushHostOptions): Promise<boolean> {
  const subscription = await findPushSubscription({ host });
  if (!subscription) return false;
  try {
    return await subscription.unsubscribe();
  } catch {
    return false;
  }
}
