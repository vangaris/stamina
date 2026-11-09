import { consentWithdrawalSchema, type ConsentState } from '@stamina/contracts';
import { z } from 'zod';
import { defineRequest } from '../define-request.ts';
import { OfflinePolicy } from '../enums/offline-policy.ts';
import { RequestType } from '../enums/request-type.ts';
import type { Services, Stores, WithdrawConsent } from '../types.ts';

export const withdrawConsent = (withdrawal: WithdrawConsent['withdrawal']): WithdrawConsent => ({
  type: RequestType.WithdrawConsent,
  withdrawal,
});

/** Takes the health-data consent back: the server stops processing health data and keeps the rows until the person deletes them. Withdrawing twice is harmless. Drops the cached cleared Screening, which is health data the person no longer lets the app use. */
export const withdrawConsentDefinition = defineRequest<WithdrawConsent, Services, Stores>({
  schema: z.object({
    type: z.literal(RequestType.WithdrawConsent),
    withdrawal: consentWithdrawalSchema,
  }),
  offline: OfflinePolicy.Never,
  handler: async ({ withdrawal }, { services }): Promise<ConsentState> => {
    const state = await services.api.withdrawConsent(withdrawal);
    await services.planCache.deleteClearedScreening();
    return state;
  },
});
