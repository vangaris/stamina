import { exerciseDislikesSchema, type ExerciseDislikes } from '@stamina/contracts';
import { z } from 'zod';
import { defineRequest } from '../define-request.ts';
import { OfflinePolicy } from '../enums/offline-policy.ts';
import { RequestType } from '../enums/request-type.ts';
import type { SaveExerciseDislikesRequest, Services, Stores } from '../types.ts';

export const saveExerciseDislikes = (dislikes: ExerciseDislikes): SaveExerciseDislikesRequest => ({
  type: RequestType.SaveExerciseDislikes,
  dislikes,
});

/**
 * Replaces the exercises the person does not want in their plan and answers with the stored list.
 * Online only: offline it rejects `AppErrorCode.Offline` and nothing is kept. A list outside the
 * limits (too long, repeats) is rejected by the schema before anything is sent; an id the library
 * does not have is an `ApiError` 400. Never logged: the list is health data.
 */
export const saveExerciseDislikesDefinition = defineRequest<
  SaveExerciseDislikesRequest,
  Services,
  Stores
>({
  schema: z.object({
    type: z.literal(RequestType.SaveExerciseDislikes),
    dislikes: exerciseDislikesSchema,
  }),
  offline: OfflinePolicy.Never,
  handler: ({ dislikes }, { services }) => services.api.saveExerciseDislikes(dislikes),
});
