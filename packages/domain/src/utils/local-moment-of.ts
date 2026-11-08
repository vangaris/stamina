import { MINUTES_PER_HOUR } from '../config.ts';
import type { LocalMoment } from '../types.ts';

/** One formatter per zone: building it is the slow part, and a run asks about the same few zones. */
const formatters = new Map<string, Intl.DateTimeFormat>();

function formatterFor(timeZone: string): Intl.DateTimeFormat {
  let formatter = formatters.get(timeZone);
  if (formatter === undefined) {
    formatter = new Intl.DateTimeFormat('en-US', {
      timeZone,
      hourCycle: 'h23',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
    formatters.set(timeZone, formatter);
  }
  return formatter;
}

/**
 * The wall clock in `timeZone` at the instant `now`: the calendar day (`YYYY-MM-DD`) and the minutes
 * since local midnight (0 to 1439). Throws a `RangeError` for a zone the runtime does not know
 * (`isValidTimeZone` checks first).
 */
export function localMomentOf(now: Date, timeZone: string): LocalMoment {
  const parts = new Map<string, string>(
    formatterFor(timeZone)
      .formatToParts(now)
      .map((part): [string, string] => [part.type, part.value]),
  );
  const field = (type: Intl.DateTimeFormatPartTypes) => parts.get(type) ?? '';
  return {
    date: `${field('year')}-${field('month')}-${field('day')}`,
    minutes: Number(field('hour')) * MINUTES_PER_HOUR + Number(field('minute')),
  };
}
