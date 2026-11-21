import { RecordStatus } from '@stamina/contracts';
import { z } from 'zod';
import { defineRequest } from '../define-request.ts';
import { OfflinePolicy } from '../enums/offline-policy.ts';
import { RequestType } from '../enums/request-type.ts';
import type { AcceptEventPrepRequest, Services, Stores } from '../types.ts';

export const acceptEventPrep = (activityId: string): AcceptEventPrepRequest => ({
  type: RequestType.AcceptEventPrep,
  activityId,
});

/**
 * Reshapes the weeks toward one tournament as the rules compute it now: `Saved` with the one
 * Change set (undo restores every week) and the Program as it now is, or `Rejected` with why not
 * (a safety veto, already prepared, nothing to change). Needs the server (`Never`): it changes the
 * plan, so it is never queued. The cached week is replaced by the answer. Never logged.
 */
export const acceptEventPrepDefinition = defineRequest<AcceptEventPrepRequest, Services, Stores>({
  schema: z.object({ type: z.literal(RequestType.AcceptEventPrep), activityId: z.uuid() }),
  offline: OfflinePolicy.Never,
  handler: async ({ activityId }, { services }) => {
    const result = await services.api.acceptEventPrep(activityId);
    if (result.status === RecordStatus.Saved && result.program) {
      await services.planCache.saveProgram(result.program);
    }
    return result;
  },
});
