import { z } from 'zod';
import { defineRequest } from '../define-request.ts';
import { OfflinePolicy } from '../enums/offline-policy.ts';
import { RequestType } from '../enums/request-type.ts';
import type { GetChangeSetsRequest, Services, Stores } from '../types.ts';

export const getChangeSets = (): GetChangeSetsRequest => ({ type: RequestType.GetChangeSets });

/**
 * The person's latest accepted changes to the Program, newest first, each with whether it was
 * undone and the last moment it can be. Needs the server (`Never`): an Undo needs it too, so an
 * offline list would offer what cannot be done. Never logged.
 */
export const getChangeSetsDefinition = defineRequest<GetChangeSetsRequest, Services, Stores>({
  schema: z.object({ type: z.literal(RequestType.GetChangeSets) }),
  offline: OfflinePolicy.Never,
  handler: async (_request, { services }) => (await services.api.getChangeSets()).changeSets,
});
