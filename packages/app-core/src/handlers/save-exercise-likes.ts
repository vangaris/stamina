import { exerciseLikesSchema, type ExerciseLikes } from '@stamina/contracts';
import { z } from 'zod';
import { defineRequest } from '../define-request.ts';
import { OfflinePolicy } from '../enums/offline-policy.ts';
import { RequestType } from '../enums/request-type.ts';
import type { SaveExerciseLikesRequest, Services, Stores } from '../types.ts';

export const saveExerciseLikes = (likes: ExerciseLikes): SaveExerciseLikesRequest => ({
  type: RequestType.SaveExerciseLikes,
  likes,
});

/**
 * Replaces the exercises the person likes and answers with the stored list.
 * Online only: offline it rejects `AppErrorCode.Offline` and nothing is kept. A list outside the
 * limits (too long, repeats) is rejected by the schema before anything is sent; an id the library
 * does not have is an `ApiError` 400. Never logged: the list is health data.
 */
export const saveExerciseLikesDefinition = defineRequest<
  SaveExerciseLikesRequest,
  Services,
  Stores
>({
  schema: z.object({
    type: z.literal(RequestType.SaveExerciseLikes),
    likes: exerciseLikesSchema,
  }),
  offline: OfflinePolicy.Never,
  handler: ({ likes }, { services }) => services.api.saveExerciseLikes(likes),
});
