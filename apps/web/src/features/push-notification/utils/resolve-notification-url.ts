import { PUSH_DEFAULT_URL } from '../config.ts';

/**
 * The address a tap on a notification opens. `data` is what the push handler stored on the
 * notification (`{ url }`); its `url` is resolved against `origin`. A missing, unreadable or
 * foreign-origin `url` opens the default path instead: a push can only ever open this app.
 */
export function resolveNotificationUrl(data: unknown, origin: string): string {
  const url =
    typeof data === 'object' && data !== null ? (data as { url?: unknown }).url : undefined;
  try {
    if (typeof url === 'string' && url !== '') {
      const resolved = new URL(url, origin);
      if (resolved.origin === new URL(origin).origin) return resolved.href;
    }
  } catch {
    // Not a URL: the default path below.
  }
  return new URL(PUSH_DEFAULT_URL, origin).href;
}
