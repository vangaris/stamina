import { MS_PER_DAY } from '@stamina/domain';
import { Locale } from '@stamina/i18n';
import { EL_INACTIVITY_COPY } from './copy/el.ts';
import { EN_INACTIVITY_COPY } from './copy/en.ts';
import type { InactivityCopy } from './types.ts';

/** An account unused for this many months is deleted (after the warning). */
export const INACTIVITY_LIMIT_MONTHS = 24;

/** The warning email goes out this long before the deletion, and the deletion waits at least this long after it. */
export const INACTIVITY_WARNING_DAYS = 30;

/** `GET /me` records that the person is active at most this often. */
export const LAST_ACTIVE_TOUCH_INTERVAL_MS = MS_PER_DAY;

/** The warning's words per language: fixed text, no health data and nothing about the person but the date. */
export const INACTIVITY_COPY: Readonly<Record<Locale, InactivityCopy>> = {
  [Locale.En]: EN_INACTIVITY_COPY,
  [Locale.El]: EL_INACTIVITY_COPY,
};

/** How the deletion date is written per language (`Intl` locale tags): day first in both. */
export const DATE_LOCALE: Readonly<Record<Locale, string>> = {
  [Locale.En]: 'en-GB',
  [Locale.El]: 'el-GR',
};

/** The Neon Auth table that holds the sign-in addresses (`id` is the JWT `sub`), as a regclass name. */
export const NEON_AUTH_USER_TABLE = 'neon_auth."user"';

/** The log line of one sweep: its counts, nothing about who. */
export const INACTIVITY_SWEEP_EVENT = 'inactivity_sweep';

/** The log line of one warning that threw: the error's class name only, never its message. */
export const INACTIVITY_ERROR_EVENT = 'inactivity_error';
/** The `error_type` of a throw that is not an `Error`. */
export const UNKNOWN_ERROR_TYPE = 'unknown';
