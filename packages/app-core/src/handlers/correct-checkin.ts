import { RecordStatus, submitCheckinSchema } from '@stamina/contracts';
import { z } from 'zod';
import { defineRequest } from '../define-request.ts';
import { OfflinePolicy } from '../enums/offline-policy.ts';
import { RequestType } from '../enums/request-type.ts';
import type { CorrectCheckinRequest, Services, Stores } from '../types.ts';

export const correctCheckin = (
  checkin: CorrectCheckinRequest['checkin'],
): CorrectCheckinRequest => ({
  type: RequestType.CorrectCheckin,
  checkin,
});

/**
 * A newer Check-in for a day that has one: `Saved` (the newer is the one that counts; `recorded`
 * false for a replay) or `Rejected` (no Check-in that day, or a day too far back). Needs the
 * server (`Never`), which also refreshes the suggestions the corrected answers change. The cached
 * latest Check-in is replaced when the correction is the newest. Never logged: it is health data.
 */
export const correctCheckinDefinition = defineRequest<CorrectCheckinRequest, Services, Stores>({
  schema: z.object({ type: z.literal(RequestType.CorrectCheckin), checkin: submitCheckinSchema }),
  offline: OfflinePolicy.Never,
  handler: async ({ checkin }, { services }) => {
    const result = await services.api.correctCheckin(checkin);
    if (result.status === RecordStatus.Saved)
      await services.planCache.saveLatestCheckin(result.checkin);
    return result;
  },
});
