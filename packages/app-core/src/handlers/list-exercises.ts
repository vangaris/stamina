import type { ExerciseChoice } from '@stamina/contracts';
import { z } from 'zod';
import { defineRequest } from '../define-request.ts';
import { OfflinePolicy } from '../enums/offline-policy.ts';
import { RequestType } from '../enums/request-type.ts';
import type { ListExercisesRequest, Services, Stores } from '../types.ts';

export const listExercises = (): ListExercisesRequest => ({ type: RequestType.ListExercises });

/**
 * Every exercise of the library with its names, for a picker. Online only: the screen that reads
 * it needs the server's library, and a stale copy could offer an exercise the server no longer has.
 */
export const listExercisesDefinition = defineRequest<ListExercisesRequest, Services, Stores>({
  schema: z.object({ type: z.literal(RequestType.ListExercises) }),
  offline: OfflinePolicy.Never,
  handler: (_request, { services }): Promise<ExerciseChoice[]> => services.api.listExercises(),
});
