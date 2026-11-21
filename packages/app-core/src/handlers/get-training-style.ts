import { z } from 'zod';
import { defineRequest } from '../define-request.ts';
import { OfflinePolicy } from '../enums/offline-policy.ts';
import { RequestType } from '../enums/request-type.ts';
import type { GetTrainingStyleRequest, Services, Stores } from '../types.ts';

export const getTrainingStyle = (): GetTrainingStyleRequest => ({
  type: RequestType.GetTrainingStyle,
});

/**
 * How the person likes to train (`style` is `null` for none). Online only: the screen that reads it
 * edits the server's value.
 */
export const getTrainingStyleDefinition = defineRequest<GetTrainingStyleRequest, Services, Stores>({
  schema: z.object({ type: z.literal(RequestType.GetTrainingStyle) }),
  offline: OfflinePolicy.Never,
  handler: (_request, { services }) => services.api.getTrainingStyle(),
});
