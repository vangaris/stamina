import { equipmentSchema, type EquipmentChoice } from '@stamina/contracts';
import { z } from 'zod';
import { defineRequest } from '../define-request.ts';
import { OfflinePolicy } from '../enums/offline-policy.ts';
import { RequestType } from '../enums/request-type.ts';
import type { SaveEquipmentRequest, Services, Stores } from '../types.ts';

export const saveEquipment = (choice: EquipmentChoice): SaveEquipmentRequest => ({
  type: RequestType.SaveEquipment,
  choice,
});

/**
 * Replaces the equipment the person has (an empty list means "not said") and answers with the
 * stored list. Online only: offline it rejects `AppErrorCode.Offline` and nothing is kept. An item
 * the app does not know, or a repeat, is rejected by the schema before anything is sent. The plan
 * uses it for weeks made after it, unless that would leave a Session unfillable.
 */
export const saveEquipmentDefinition = defineRequest<SaveEquipmentRequest, Services, Stores>({
  schema: z.object({
    type: z.literal(RequestType.SaveEquipment),
    choice: equipmentSchema,
  }),
  offline: OfflinePolicy.Never,
  handler: ({ choice }, { services }) => services.api.saveEquipment(choice),
});
