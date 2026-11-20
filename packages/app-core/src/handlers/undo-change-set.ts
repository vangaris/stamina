import { z } from 'zod';
import { defineRequest } from '../define-request.ts';
import { OfflinePolicy } from '../enums/offline-policy.ts';
import { RequestType } from '../enums/request-type.ts';
import type { Services, Stores, UndoChangeSetRequest } from '../types.ts';

export const undoChangeSet = (changeSetId: string): UndoChangeSetRequest => ({
  type: RequestType.UndoChangeSet,
  changeSetId,
});

/**
 * Undoes one accepted change: `Saved` with the Program as it now is (`recorded` false for an Undo
 * the server already has) or `Rejected` with why (the Session was started, another change
 * replaced it, or the window passed) and the Program to show. Needs the server (`Never`). The
 * cached week is replaced by the answer, so the Calendar and Today show the restored plan. Never
 * logged.
 */
export const undoChangeSetDefinition = defineRequest<UndoChangeSetRequest, Services, Stores>({
  schema: z.object({ type: z.literal(RequestType.UndoChangeSet), changeSetId: z.uuid() }),
  offline: OfflinePolicy.Never,
  handler: async ({ changeSetId }, { services }) => {
    const result = await services.api.undoChangeSet(changeSetId);
    if (result.program) await services.planCache.saveProgram(result.program);
    return result;
  },
});
