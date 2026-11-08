import { reminderSettingsSchema, type ReminderSettings } from '@stamina/contracts';
import { z } from 'zod';
import { defineRequest } from '../define-request.ts';
import { OfflinePolicy } from '../enums/offline-policy.ts';
import { RequestType } from '../enums/request-type.ts';
import type { SaveRemindersRequest, Services, Stores } from '../types.ts';

export const saveReminders = (settings: ReminderSettings): SaveRemindersRequest => ({
  type: RequestType.SaveReminders,
  settings,
});

/**
 * Saves the daily reminder: on or off, the local time (a quarter hour), the time zone and the
 * address for when there is no push. Online only: offline it rejects `AppErrorCode.Offline` and
 * nothing is kept, so the person tries again with signal. A time off the quarter hour, a time
 * zone that does not exist or an invalid address is rejected by the schema before anything is
 * sent. Never logged: the address is personal data.
 */
export const saveRemindersDefinition = defineRequest<SaveRemindersRequest, Services, Stores>({
  schema: z.object({
    type: z.literal(RequestType.SaveReminders),
    settings: reminderSettingsSchema,
  }),
  offline: OfflinePolicy.Never,
  handler: ({ settings }, { services }) => services.api.saveReminders(settings),
});
