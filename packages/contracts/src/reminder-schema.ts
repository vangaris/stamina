import { isPushServiceEndpoint, isValidTimeZone, REMINDER_TIME_PATTERN } from '@stamina/domain';
import { z } from 'zod';
import {
  BASE64_URL,
  MAX_EMAIL_LENGTH,
  MAX_PUSH_ENDPOINT_LENGTH,
  MAX_PUSH_KEY_LENGTH,
  PUSH_ENDPOINT_PROTOCOL,
} from './config.ts';

/** The daily Check-in reminder: when (the person's local time, on a quarter hour) and where the email goes. */
export const reminderSettingsSchema = z.object({
  enabled: z.boolean(),
  /** `HH:MM`, 24-hour, local to `timeZone`. */
  time: z.string().regex(REMINDER_TIME_PATTERN),
  /** An IANA zone such as `Europe/Athens`; the device reports it. */
  timeZone: z.string().refine(isValidTimeZone),
  /** Where the reminder goes when there is no push subscription; null when the person gave none. */
  email: z.email().max(MAX_EMAIL_LENGTH).nullable(),
});

/**
 * A browser's Web Push subscription (`PushSubscription.toJSON()`): an endpoint on a known push
 * service (the server posts to it, so no other host is accepted) and two keys.
 */
export const pushSubscriptionSchema = z.object({
  endpoint: z
    .url({ protocol: PUSH_ENDPOINT_PROTOCOL })
    .max(MAX_PUSH_ENDPOINT_LENGTH)
    .refine(isPushServiceEndpoint),
  keys: z.object({
    p256dh: z.string().regex(BASE64_URL).max(MAX_PUSH_KEY_LENGTH),
    auth: z.string().regex(BASE64_URL).max(MAX_PUSH_KEY_LENGTH),
  }),
});

/**
 * What the reminder screen needs. `reminder` is null before the first save. `pushSubscribed` says a
 * device is registered; the keys never leave the server. `vapidPublicKey` (base64url) is what a
 * browser needs to subscribe, null when the server cannot send push.
 */
export const reminderStateSchema = z.object({
  reminder: reminderSettingsSchema.nullable(),
  pushSubscribed: z.boolean(),
  vapidPublicKey: z.string().nullable(),
});

/** A reminder in the data export: the settings and whether a device is registered, never the keys. */
export const exportedReminderSchema = reminderSettingsSchema.extend({
  pushSubscribed: z.boolean(),
});
