import { isValidTimeZone, REMINDER_TIME_PATTERN } from '@stamina/domain';
import { z } from 'zod';

/** Longest an email address may be (RFC 5321). */
const MAX_EMAIL_LENGTH = 254;
/** A Web Push endpoint is a long URL; the keys are base64url, 65 and 16 bytes. */
const MAX_ENDPOINT_LENGTH = 2048;
const MAX_KEY_LENGTH = 128;
const BASE64_URL = /^[A-Za-z0-9_-]+$/;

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

/** A browser's Web Push subscription (`PushSubscription.toJSON()`): an https endpoint and two keys. */
export const pushSubscriptionSchema = z.object({
  endpoint: z.url({ protocol: /^https$/ }).max(MAX_ENDPOINT_LENGTH),
  keys: z.object({
    p256dh: z.string().regex(BASE64_URL).max(MAX_KEY_LENGTH),
    auth: z.string().regex(BASE64_URL).max(MAX_KEY_LENGTH),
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
