import { z } from 'zod';
import { defineRequest } from '../define-request.ts';
import { OfflinePolicy } from '../enums/offline-policy.ts';
import { RequestType } from '../enums/request-type.ts';
import type { GetChangeOptionsRequest, Services, Stores } from '../types.ts';

export const getChangeOptions = (adaptationId: string): GetChangeOptionsRequest => ({
  type: RequestType.GetChangeOptions,
  adaptationId,
});

/**
 * The Options the rules offer for one suggestion, with how far each reaches. Online only: the
 * rules run on the server and the choice must still hold when it is accepted. Never logged: what
 * is offered follows from health data.
 */
export const getChangeOptionsDefinition = defineRequest<GetChangeOptionsRequest, Services, Stores>({
  schema: z.object({ type: z.literal(RequestType.GetChangeOptions), adaptationId: z.uuid() }),
  offline: OfflinePolicy.Never,
  handler: ({ adaptationId }, { services }) => services.api.getChangeOptions(adaptationId),
});
