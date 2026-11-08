import { isValidTimeZone } from '@stamina/domain';
import { FALLBACK_TIME_ZONE } from '../config.ts';

const readBrowserTimeZone = (): string | undefined =>
  Intl.DateTimeFormat().resolvedOptions().timeZone;

/**
 * The IANA time zone of this phone (`Europe/Athens`), which the reminder time is local to. A
 * browser that reports none, or one the server would not know, gives UTC rather than a refused save.
 */
export function deviceTimeZone(read: () => string | undefined = readBrowserTimeZone): string {
  const zone = read();
  return zone !== undefined && isValidTimeZone(zone) ? zone : FALLBACK_TIME_ZONE;
}
