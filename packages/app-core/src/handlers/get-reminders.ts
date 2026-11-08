import { z } from 'zod';
import { defineRequest } from '../define-request.ts';
import { OfflinePolicy } from '../enums/offline-policy.ts';
import { RequestType } from '../enums/request-type.ts';
import type { GetRemindersRequest, Services, Stores } from '../types.ts';

export const getReminders = (): GetRemindersRequest => ({ type: RequestType.GetReminders });

/**
 * The reminder settings (null before the first save), whether a device is registered for push,
 * and the public key a browser subscribes with. Online only: the screen that reads it needs the
 * server's state, and a stale copy could show a reminder that is already off. Never logged: the
 * address and push endpoint are personal data.
 */
export const getRemindersDefinition = defineRequest<GetRemindersRequest, Services, Stores>({
  schema: z.object({ type: z.literal(RequestType.GetReminders) }),
  offline: OfflinePolicy.Never,
  handler: (_request, { services }) => services.api.getReminders(),
});
