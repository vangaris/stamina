import { foodLikesSchema, type FoodLikes } from '@stamina/contracts';
import { z } from 'zod';
import { defineRequest } from '../define-request.ts';
import { OfflinePolicy } from '../enums/offline-policy.ts';
import { RequestType } from '../enums/request-type.ts';
import type { SaveFoodLikesRequest, Services, Stores } from '../types.ts';

export const saveFoodLikes = (likes: FoodLikes): SaveFoodLikesRequest => ({
  type: RequestType.SaveFoodLikes,
  likes,
});

/**
 * Replaces the foods the person likes, after the Unlock Meals setup, and answers with the
 * stored list. Online only: offline it rejects `AppErrorCode.Offline` and nothing is kept. A list
 * outside the limits is rejected by the schema before anything is sent; before the setup (404) or
 * while Nutrition is off (422) it is an `ApiError`. Never logged: likes are health-adjacent.
 */
export const saveFoodLikesDefinition = defineRequest<SaveFoodLikesRequest, Services, Stores>({
  schema: z.object({
    type: z.literal(RequestType.SaveFoodLikes),
    likes: foodLikesSchema,
  }),
  offline: OfflinePolicy.Never,
  handler: ({ likes }, { services }) => services.api.saveFoodLikes(likes),
});
