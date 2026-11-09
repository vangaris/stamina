import type { Locale } from '@stamina/i18n';
import { DATE_LOCALE, INACTIVITY_COPY, INACTIVITY_LIMIT_MONTHS } from './config.ts';
import type { InactivityWarning } from './types.ts';

/**
 * The warning email in the person's language: that the account will be deleted on `deletionDate`
 * (written out in that language, UTC), how to keep it (open the app; a link to the web origin
 * when known) and why they got it. Fixed text only.
 */
export function buildInactivityWarning(
  locale: Locale,
  deletionDate: Date,
  webOrigin?: string,
): InactivityWarning {
  const copy = INACTIVITY_COPY[locale];
  const params = {
    date: deletionDate.toLocaleDateString(DATE_LOCALE[locale], {
      dateStyle: 'long',
      timeZone: 'UTC',
    }),
    months: INACTIVITY_LIMIT_MONTHS,
  };
  const link = webOrigin === undefined ? [] : [`${copy.openApp}: ${webOrigin}`];
  return {
    subject: copy.subject(params),
    text: [copy.body(params), copy.keep, ...link, copy.footer].join('\n\n'),
  };
}
