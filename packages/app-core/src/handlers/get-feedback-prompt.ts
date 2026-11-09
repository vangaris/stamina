import { z } from 'zod';
import { defineRequest } from '../define-request.ts';
import { OfflinePolicy } from '../enums/offline-policy.ts';
import { RequestType } from '../enums/request-type.ts';
import type { GetFeedbackPromptRequest, Services, Stores } from '../types.ts';
import { isNetworkFailure } from '../utils/is-network-failure.ts';

export const getFeedbackPrompt = (): GetFeedbackPromptRequest => ({
  type: RequestType.GetFeedbackPrompt,
});

/**
 * Whether the week-4 prompt is due: the person is in their days 22 to 28 and has not answered. It
 * is a nicety, so with no signal (offline, or the send cannot reach the server) it resolves
 * `{ due: false }` and the prompt waits for the next visit; `Always` because the handler copes
 * with being offline itself. A server error still rejects.
 */
export const getFeedbackPromptDefinition = defineRequest<
  GetFeedbackPromptRequest,
  Services,
  Stores
>({
  schema: z.object({ type: z.literal(RequestType.GetFeedbackPrompt) }),
  offline: OfflinePolicy.Always,
  handler: async (_request, { services }) => {
    if (!services.network.isOnline()) return { due: false };
    try {
      return await services.api.getFeedbackPrompt();
    } catch (thrown) {
      if (isNetworkFailure(thrown)) return { due: false };
      throw thrown;
    }
  },
});
