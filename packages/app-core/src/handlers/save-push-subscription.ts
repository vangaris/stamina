import { pushSubscriptionSchema, type PushSubscriptionJson } from '@stamina/contracts';
import { z } from 'zod';
import { defineRequest } from '../define-request.ts';
import { OfflinePolicy } from '../enums/offline-policy.ts';
import { RequestType } from '../enums/request-type.ts';
import type { SavePushSubscriptionRequest, Services, Stores } from '../types.ts';

export const savePushSubscription = (
  subscription: PushSubscriptionJson,
): SavePushSubscriptionRequest => ({
  type: RequestType.SavePushSubscription,
  subscription,
});

/**
 * Registers this device for push, replacing an earlier registration. Online only, never queued:
 * a subscription is tied to the browser that made it and may be gone by the time a replay runs.
 * A malformed subscription is rejected by the schema before anything is sent. Never logged: the
 * endpoint and keys identify the device.
 */
export const savePushSubscriptionDefinition = defineRequest<
  SavePushSubscriptionRequest,
  Services,
  Stores
>({
  schema: z.object({
    type: z.literal(RequestType.SavePushSubscription),
    subscription: pushSubscriptionSchema,
  }),
  offline: OfflinePolicy.Never,
  handler: ({ subscription }, { services }) => services.api.savePushSubscription(subscription),
});
