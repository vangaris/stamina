import { foodDislikesSchema, type FoodDislikes } from '@stamina/contracts';
import { z } from 'zod';
import { defineRequest } from '../define-request.ts';
import { OfflinePolicy } from '../enums/offline-policy.ts';
import { RequestType } from '../enums/request-type.ts';
import type { SaveFoodDislikesRequest, Services, Stores } from '../types.ts';

export const saveFoodDislikes = (dislikes: FoodDislikes): SaveFoodDislikesRequest => ({
  type: RequestType.SaveFoodDislikes,
  dislikes,
});

/**
 * Replaces the foods the person does not want, after the Unlock Meals setup, and answers with the
 * stored list. Online only: offline it rejects `AppErrorCode.Offline` and nothing is kept. A list
 * outside the limits is rejected by the schema before anything is sent; before the setup (404) or
 * while Nutrition is off (422) it is an `ApiError`. Never logged: dislikes are health data.
 */
export const saveFoodDislikesDefinition = defineRequest<SaveFoodDislikesRequest, Services, Stores>({
  schema: z.object({
    type: z.literal(RequestType.SaveFoodDislikes),
    dislikes: foodDislikesSchema,
  }),
  offline: OfflinePolicy.Never,
  handler: ({ dislikes }, { services }) => services.api.saveFoodDislikes(dislikes),
});
