import { z } from 'zod';
import { defineRequest } from '../define-request.ts';
import { OfflinePolicy } from '../enums/offline-policy.ts';
import { RequestType } from '../enums/request-type.ts';
import type { GetExerciseLikesRequest, Services, Stores } from '../types.ts';

export const getExerciseLikes = (): GetExerciseLikesRequest => ({
  type: RequestType.GetExerciseLikes,
});

/**
 * The exercises the person likes, sorted. Online only: the screen that
 * reads it edits the server's list. Never logged: the list is health data.
 */
export const getExerciseLikesDefinition = defineRequest<GetExerciseLikesRequest, Services, Stores>({
  schema: z.object({ type: z.literal(RequestType.GetExerciseLikes) }),
  offline: OfflinePolicy.Never,
  handler: (_request, { services }) => services.api.getExerciseLikes(),
});
