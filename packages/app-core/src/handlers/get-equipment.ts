import { z } from 'zod';
import { defineRequest } from '../define-request.ts';
import { OfflinePolicy } from '../enums/offline-policy.ts';
import { RequestType } from '../enums/request-type.ts';
import type { GetEquipmentRequest, Services, Stores } from '../types.ts';

export const getEquipment = (): GetEquipmentRequest => ({
  type: RequestType.GetEquipment,
});

/**
 * The equipment the person has (an empty list when they have not said). Online only: the screen
 * that reads it edits the server's value.
 */
export const getEquipmentDefinition = defineRequest<GetEquipmentRequest, Services, Stores>({
  schema: z.object({ type: z.literal(RequestType.GetEquipment) }),
  offline: OfflinePolicy.Never,
  handler: (_request, { services }) => services.api.getEquipment(),
});
