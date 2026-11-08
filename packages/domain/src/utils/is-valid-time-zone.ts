import { MAX_TIME_ZONE_LENGTH } from '../config.ts';

/** Whether `name` is an IANA time zone this runtime knows (`Europe/Athens`, `UTC`). */
export function isValidTimeZone(name: string): boolean {
  if (name.length === 0 || name.length > MAX_TIME_ZONE_LENGTH) return false;
  try {
    new Intl.DateTimeFormat('en', { timeZone: name });
    return true;
  } catch {
    return false;
  }
}
