import type { Locale } from '@stamina/i18n';

/** A day (`YYYY-MM-DD`) written in the person's language with the given Intl options (UTC, like the day itself). */
export function formatCalendarDate(
  date: string,
  locale: Locale,
  format: Intl.DateTimeFormatOptions,
): string {
  return new Intl.DateTimeFormat(locale, format).format(new Date(`${date}T00:00:00Z`));
}
