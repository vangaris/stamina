import type { Locale } from '@stamina/i18n';
import { REMINDER_COPY, REMINDER_URL_PATH } from './config.ts';
import type { ReminderMessage } from './types.ts';

/**
 * The reminder in the person's language: the push message (a title, a body and where a tap goes)
 * and the email (subject, the same body, a link to `<webOrigin>/today` when the origin is known,
 * and why it was sent). Fixed text only: it carries nothing about the person, no score, no answer.
 */
export function buildReminderMessage(locale: Locale, webOrigin?: string): ReminderMessage {
  const copy = REMINDER_COPY[locale];
  const link = webOrigin === undefined ? [] : [`${copy.openApp}: ${webOrigin}${REMINDER_URL_PATH}`];
  return {
    push: { title: copy.title, body: copy.body, url: REMINDER_URL_PATH },
    email: { subject: copy.subject, text: [copy.body, ...link, copy.footer].join('\n\n') },
  };
}
