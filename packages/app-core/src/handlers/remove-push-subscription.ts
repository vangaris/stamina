import { z } from 'zod';
import { defineRequest } from '../define-request.ts';
import { OfflinePolicy } from '../enums/offline-policy.ts';
import { RequestType } from '../enums/request-type.ts';
import type { RemovePushSubscriptionRequest, Services, Stores } from '../types.ts';

export const removePushSubscription = (): RemovePushSubscriptionRequest => ({
  type: RequestType.RemovePushSubscription,
});

/** Removes the registered device, so the reminder goes by email. Online only. Never logged. */
export const removePushSubscriptionDefinition = defineRequest<
  RemovePushSubscriptionRequest,
  Services,
  Stores
>({
  schema: z.object({ type: z.literal(RequestType.RemovePushSubscription) }),
  offline: OfflinePolicy.Never,
  handler: (_request, { services }) => services.api.removePushSubscription(),
});
