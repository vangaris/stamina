import { z } from 'zod';
import { defineRequest } from '../define-request.ts';
import { OfflinePolicy } from '../enums/offline-policy.ts';
import { RequestType } from '../enums/request-type.ts';
import type { CancelEventRequest, Services, Stores } from '../types.ts';

export const cancelEvent = (activityId: string): CancelEventRequest => ({
  type: RequestType.CancelEvent,
  activityId,
});

/**
 * Takes an Event off the calendar. Offline it waits in the offline queue; cancelling twice is a
 * replay on the server (`recorded: false`). Never logged.
 */
export const cancelEventDefinition = defineRequest<CancelEventRequest, Services, Stores>({
  schema: z.object({ type: z.literal(RequestType.CancelEvent), activityId: z.uuid() }),
  offline: OfflinePolicy.Queue,
  handler: ({ activityId }, { services }) => services.api.cancelEvent(activityId),
});
