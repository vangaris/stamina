import { z } from 'zod';
import { defineRequest } from '../define-request.ts';
import { OfflinePolicy } from '../enums/offline-policy.ts';
import { RequestType } from '../enums/request-type.ts';
import type { GetAccountEmailRequest, Services, Stores } from '../types.ts';

export const getAccountEmail = (): GetAccountEmailRequest => ({
  type: RequestType.GetAccountEmail,
});

/**
 * The address the person signed in with, or null when there is no session or the auth provider
 * gave none; the reminder screen offers it as the default address. Online only (the session is
 * read from the auth service). Never logged.
 */
export const getAccountEmailDefinition = defineRequest<GetAccountEmailRequest, Services, Stores>({
  schema: z.object({ type: z.literal(RequestType.GetAccountEmail) }),
  offline: OfflinePolicy.Never,
  handler: async (_request, { services }) => (await services.auth.getSession())?.email ?? null,
});
