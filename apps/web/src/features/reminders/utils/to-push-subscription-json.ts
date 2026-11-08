import { pushSubscriptionSchema, type PushSubscriptionJson } from '@stamina/contracts';
import type { PushSubscriptionLike } from '../types.ts';

/**
 * The browser's subscription in the shape the server stores (`endpoint` and the two keys), or
 * null when the browser handed over something the server would refuse (an endpoint that is not
 * https, a missing key), so the screen can say it failed instead of sending it.
 */
export function toPushSubscriptionJson(
  subscription: Pick<PushSubscriptionLike, 'toJSON'>,
): PushSubscriptionJson | null {
  const parsed = pushSubscriptionSchema.safeParse(subscription.toJSON());
  return parsed.success ? parsed.data : null;
}
