import { PushLanguage } from './enums/push-language.ts';
import type { PushFallbackCopy } from './types.ts';

/** Where a tap on a reminder goes when the push names no usable path. */
export const PUSH_DEFAULT_URL = '/calendar';

/** The app icon and the small monochrome badge a notification shows (both are in the precache). */
export const NOTIFICATION_ICON = '/pwa-192x192.png';
export const NOTIFICATION_BADGE = '/pwa-64x64.png';

/** A tap focuses a window of the app whether or not this worker already controls it. */
export const WINDOW_CLIENTS_QUERY = { type: 'window', includeUncontrolled: true } as const;

/** The notification is replaced, not stacked, when a second reminder arrives. */
export const NOTIFICATION_TAG = 'stamina-daily-checkin';

/** Matches a language tag such as `el` or `el-GR`. */
export const GREEK_LANGUAGE = /^el(?:-|$)/i;

/** Fixed reminder text for a push without a readable payload: generic, no health data. */
export const PUSH_FALLBACK_COPY: PushFallbackCopy = {
  [PushLanguage.En]: { title: 'Stamina', body: 'Time for your daily Check-in' },
  [PushLanguage.El]: { title: 'Stamina', body: 'Ώρα για το καθημερινό σου Check-in' },
};
