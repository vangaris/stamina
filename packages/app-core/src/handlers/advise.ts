import { adviceRequestSchema, type AdviceRequest } from '@stamina/contracts';
import { z } from 'zod';
import { defineRequest } from '../define-request.ts';
import { OfflinePolicy } from '../enums/offline-policy.ts';
import { RequestType } from '../enums/request-type.ts';
import type { AdviseRequest, Services, Stores } from '../types.ts';

export const advise = (advice: AdviceRequest): AdviseRequest => ({
  type: RequestType.Advise,
  advice,
});

/**
 * One ready-made question about one item of the plan. Online only: offline it rejects
 * `AppErrorCode.Offline` and nothing is kept, so the person asks again with signal. A question
 * the topic does not offer is rejected by the schema before anything is sent. The result is
 * always an answer: text, or why there is none (`unavailable`). Never logged, never stored: the
 * question and the answer concern the person's plan.
 */
export const adviseDefinition = defineRequest<AdviseRequest, Services, Stores>({
  schema: z.object({
    type: z.literal(RequestType.Advise),
    advice: adviceRequestSchema,
  }),
  offline: OfflinePolicy.Never,
  handler: ({ advice }, { services }) => services.api.advise(advice),
});
