import { trainingStyleSchema, type TrainingStyleChoice } from '@stamina/contracts';
import { z } from 'zod';
import { defineRequest } from '../define-request.ts';
import { OfflinePolicy } from '../enums/offline-policy.ts';
import { RequestType } from '../enums/request-type.ts';
import type { SaveTrainingStyleRequest, Services, Stores } from '../types.ts';

export const saveTrainingStyle = (choice: TrainingStyleChoice): SaveTrainingStyleRequest => ({
  type: RequestType.SaveTrainingStyle,
  choice,
});

/**
 * Sets or clears (`style: null`) how the person likes to train and answers with the stored value.
 * Online only: offline it rejects `AppErrorCode.Offline` and nothing is kept. A style the app does
 * not know is rejected by the schema before anything is sent. A style only shapes plans made after it.
 */
export const saveTrainingStyleDefinition = defineRequest<
  SaveTrainingStyleRequest,
  Services,
  Stores
>({
  schema: z.object({
    type: z.literal(RequestType.SaveTrainingStyle),
    choice: trainingStyleSchema,
  }),
  offline: OfflinePolicy.Never,
  handler: ({ choice }, { services }) => services.api.saveTrainingStyle(choice),
});
