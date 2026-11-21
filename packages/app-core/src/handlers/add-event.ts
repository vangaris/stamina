import { addEventSchema, type AddEvent } from '@stamina/contracts';
import { z } from 'zod';
import { defineRequest } from '../define-request.ts';
import { OfflinePolicy } from '../enums/offline-policy.ts';
import { RequestType } from '../enums/request-type.ts';
import type { AddEventRequest, Services, Stores } from '../types.ts';

/** `event.id` comes from `newId()`, made once when the person taps Save, so a resend is recognised. */
export const addEvent = (event: AddEvent): AddEventRequest => ({
  type: RequestType.AddEvent,
  event,
});

/**
 * Plans an Event (a match, a competition, a tournament) as a hard Activity that is not played yet.
 * Offline (or when the network drops mid-send) it waits in the offline queue and resolves
 * `QUEUED_RESULT`; the server treats a resend of the same id as a replay. A `Rejected` answer
 * (a day out of range) is a result, not an error. The answer names the suggestion the Event
 * raised, if any, so the app can open the Change flow. Never logged: sport, day and minutes are
 * health data.
 */
export const addEventDefinition = defineRequest<AddEventRequest, Services, Stores>({
  schema: z.object({ type: z.literal(RequestType.AddEvent), event: addEventSchema }),
  offline: OfflinePolicy.Queue,
  handler: ({ event }, { services }) => services.api.addEvent(event),
});
