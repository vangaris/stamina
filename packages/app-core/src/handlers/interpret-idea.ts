import { typedIdeaSchema } from '@stamina/contracts';
import { z } from 'zod';
import { defineRequest } from '../define-request.ts';
import { OfflinePolicy } from '../enums/offline-policy.ts';
import { RequestType } from '../enums/request-type.ts';
import type { InterpretIdeaRequest, Services, Stores } from '../types.ts';

export const interpretIdea = (adaptationId: string, text: string): InterpretIdeaRequest => ({
  type: RequestType.InterpretIdea,
  adaptationId,
  text,
});

/**
 * Asks the server what a typed idea means for one suggestion: an Option to confirm, keep the plan,
 * pick from the buttons, or the safe reply for pain, injury or illness wording. Online only. The
 * text is read and forgotten on the server; here it is never logged, cached or queued.
 */
export const interpretIdeaDefinition = defineRequest<InterpretIdeaRequest, Services, Stores>({
  schema: z.object({
    type: z.literal(RequestType.InterpretIdea),
    adaptationId: z.uuid(),
    text: typedIdeaSchema.shape.text,
  }),
  offline: OfflinePolicy.Never,
  handler: ({ adaptationId, text }, { services }) =>
    services.api.interpretIdea(adaptationId, { text }),
});
