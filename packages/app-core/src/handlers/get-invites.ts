import { z } from 'zod';
import { defineRequest } from '../define-request.ts';
import { OfflinePolicy } from '../enums/offline-policy.ts';
import { RequestType } from '../enums/request-type.ts';
import type { GetInvitesRequest, Services, Stores } from '../types.ts';

export const getInvites = (): GetInvitesRequest => ({ type: RequestType.GetInvites });

/**
 * The person's own invite codes and which are used, topped up by the server on read; `eligible`
 * is false (and there are no codes) until they are active. Online only: the codes are issued on
 * the server, so offline it rejects `AppErrorCode.Offline`. Never logged: the codes are secrets.
 */
export const getInvitesDefinition = defineRequest<GetInvitesRequest, Services, Stores>({
  schema: z.object({ type: z.literal(RequestType.GetInvites) }),
  offline: OfflinePolicy.Never,
  handler: (_request, { services }) => services.api.getInvites(),
});
