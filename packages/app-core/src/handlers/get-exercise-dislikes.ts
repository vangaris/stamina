import { z } from 'zod';
import { defineRequest } from '../define-request.ts';
import { OfflinePolicy } from '../enums/offline-policy.ts';
import { RequestType } from '../enums/request-type.ts';
import type { GetExerciseDislikesRequest, Services, Stores } from '../types.ts';

export const getExerciseDislikes = (): GetExerciseDislikesRequest => ({
  type: RequestType.GetExerciseDislikes,
});

/**
 * The exercises the person does not want in their plan, sorted. Online only: the screen that
 * reads it edits the server's list. Never logged: the list is health data.
 */
export const getExerciseDislikesDefinition = defineRequest<
  GetExerciseDislikesRequest,
  Services,
  Stores
>({
  schema: z.object({ type: z.literal(RequestType.GetExerciseDislikes) }),
  offline: OfflinePolicy.Never,
  handler: (_request, { services }) => services.api.getExerciseDislikes(),
});
