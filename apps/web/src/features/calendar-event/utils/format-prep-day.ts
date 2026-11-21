import type { Locale } from '@stamina/i18n';

/** A day (`YYYY-MM-DD`) as "Mon 16 Nov" in the person's language, read in UTC like the day itself. */
export function formatPrepDay(date: string, locale: Locale): string {
  return new Intl.DateTimeFormat(locale, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  }).format(new Date(`${date}T00:00:00Z`));
}
