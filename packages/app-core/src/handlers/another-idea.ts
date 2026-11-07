import { anotherIdeaSchema, type AnotherIdea } from '@stamina/contracts';
import { z } from 'zod';
import { defineRequest } from '../define-request.ts';
import { OfflinePolicy } from '../enums/offline-policy.ts';
import { RequestType } from '../enums/request-type.ts';
import type { AnotherIdeaRequest, Services, Stores } from '../types.ts';

/** `input.date` is the person's calendar day, `YYYY-MM-DD` (default: today); `input.slotIndex` is the slot's place in the day's list. */
export const anotherIdea = (input: AnotherIdea): AnotherIdeaRequest => ({
  type: RequestType.AnotherIdea,
  input,
});

/**
 * Asks the server for another idea for one meal slot (the first three a day come from the AI,
 * later ones are the next template). Online only: offline it rejects `AppErrorCode.Offline` and
 * nothing is kept. `Rejected` (Nutrition off, or Meals not unlocked) is a result, not an error.
 * It does not write the Meals cache: the caller reads the day again (`getNutrition`) to refresh
 * it. Never logged: what a person is offered to eat follows from their food setup.
 */
export const anotherIdeaDefinition = defineRequest<AnotherIdeaRequest, Services, Stores>({
  schema: z.object({
    type: z.literal(RequestType.AnotherIdea),
    input: anotherIdeaSchema,
  }),
  offline: OfflinePolicy.Never,
  handler: ({ input }, { services }) => services.api.anotherIdea(input),
});
