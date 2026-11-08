import { GREEK_LANGUAGE, PUSH_DEFAULT_URL, PUSH_FALLBACK_COPY } from '../config.ts';
import { PushLanguage } from '../enums/push-language.ts';
import type { PushPayload } from '../types.ts';

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

/**
 * Reads the text of a push event into what the notification shows. The payload is the server's
 * `{ title, body, url }` JSON; anything missing, empty or unreadable (no body, not JSON, not an
 * object) falls back to fixed reminder text in `language` (a BCP 47 tag; Greek, English
 * otherwise), so a push never turns into a blank notification. Never throws.
 */
export function parsePushPayload(raw: string | null, language: string): PushPayload {
  const fallback =
    PUSH_FALLBACK_COPY[GREEK_LANGUAGE.test(language) ? PushLanguage.El : PushLanguage.En];
  let parsed: unknown;
  try {
    parsed = raw === null ? undefined : JSON.parse(raw);
  } catch {
    parsed = undefined;
  }
  const fields = (typeof parsed === 'object' && parsed !== null ? parsed : {}) as Partial<
    Record<keyof PushPayload, unknown>
  >;
  return {
    title: isNonEmptyString(fields.title) ? fields.title : fallback.title,
    body: isNonEmptyString(fields.body) ? fields.body : fallback.body,
    url: isNonEmptyString(fields.url) ? fields.url : PUSH_DEFAULT_URL,
  };
}
