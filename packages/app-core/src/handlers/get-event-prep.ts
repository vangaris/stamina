import { z } from 'zod';
import { defineRequest } from '../define-request.ts';
import { OfflinePolicy } from '../enums/offline-policy.ts';
import { RequestType } from '../enums/request-type.ts';
import type { GetEventPrepRequest, Services, Stores } from '../types.ts';

export const getEventPrep = (activityId: string): GetEventPrepRequest => ({
  type: RequestType.GetEventPrep,
  activityId,
});

/**
 * The draft of preparing for one tournament: the Sessions it would change with their sets before
 * and after, or why nothing would change. Online only: the rules run on the server, and nothing
 * is stored by asking. Never logged: it follows from health data.
 */
export const getEventPrepDefinition = defineRequest<GetEventPrepRequest, Services, Stores>({
  schema: z.object({ type: z.literal(RequestType.GetEventPrep), activityId: z.uuid() }),
  offline: OfflinePolicy.Never,
  handler: ({ activityId }, { services }) => services.api.getEventPrep(activityId),
});
