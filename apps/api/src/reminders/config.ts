import { HttpStatus } from '@stamina/contracts';
import { REMINDER_CATCH_UP_MINUTES } from '@stamina/domain';
import { Locale } from '@stamina/i18n';
import { EL_REMINDER_COPY } from './copy/el.ts';
import { EN_REMINDER_COPY } from './copy/en.ts';
import type { ReminderCopy } from './types.ts';

/** The reminder's words per language: fixed text, no health data. */
export const REMINDER_COPY: Readonly<Record<Locale, ReminderCopy>> = {
  [Locale.En]: EN_REMINDER_COPY,
  [Locale.El]: EL_REMINDER_COPY,
};

/** Where a tap on the notification, or the link in the email, leads (relative to the web origin). */
export const REMINDER_URL_PATH = '/today';

/** A push service answers with these when the subscription no longer exists. */
export const PUSH_GONE_STATUSES: readonly number[] = [HttpStatus.NotFound, HttpStatus.Gone];

/** A push service never redirects; a 3xx answer is a failure (the request uses `redirect: 'manual'`). */
export const MIN_REDIRECT_STATUS = 300;
export const MAX_REDIRECT_STATUS = 400;

const SECONDS_PER_MINUTE = 60;
/** The reminder is stale once its catch-up window is over, so a push service need not keep it longer. */
export const PUSH_TTL_SECONDS = REMINDER_CATCH_UP_MINUTES * SECONDS_PER_MINUTE;
/** RFC 8030 urgency: a daily reminder is neither time-critical nor background noise. */
export const PUSH_URGENCY = 'normal';
/** The only content coding Web Push allows (RFC 8291). */
export const PUSH_CONTENT_ENCODING = 'aes128gcm';
export const PUSH_CONTENT_TYPE = 'application/octet-stream';
/** A push service that takes longer is a failure the next run retries. */
export const PUSH_REQUEST_TIMEOUT_MS = 10_000;

/** RFC 8292: a VAPID token must not live longer than 24 hours; half a day leaves room for clock skew. */
export const VAPID_TOKEN_TTL_SECONDS = 12 * 60 * 60;
export const VAPID_AUTH_SCHEME = 'vapid';
/** The JWT header of a VAPID token: an ES256 (ECDSA P-256 with SHA-256) JWT. */
export const VAPID_TOKEN_TYPE = 'JWT';
export const VAPID_TOKEN_ALGORITHM = 'ES256';
/** `mailto:` an address, or an `https:` URL (RFC 8292, "sub"). */
export const VAPID_SUBJECT_PATTERN = /^(mailto:[^\s@]+@[^\s@]+|https:\/\/[^\s]+)$/;

/** The size of an uncompressed P-256 point (`0x04 || x || y`) and its parts. */
export const P256_POINT_BYTES = 65;
export const P256_COORDINATE_BYTES = 32;
export const P256_POINT_PREFIX = 0x04;
export const VAPID_PRIVATE_KEY_BYTES = 32;

/** RFC 8291 and RFC 8188: sizes and fixed strings of the `aes128gcm` push encryption. */
export const PUSH_SALT_BYTES = 16;
/** One record holds the whole message: 4096 is the most a push service must accept. */
export const PUSH_RECORD_SIZE = 4096;
export const PUSH_RECORD_SIZE_BYTES = 4;
/** Marks the last (here: only) record; appended to the message before it is encrypted. */
export const PUSH_PADDING_DELIMITER = 0x02;
export const CONTENT_KEY_BYTES = 16;
export const CONTENT_NONCE_BYTES = 12;
/** The shared secret of the ECDH step and the key material the two HKDF steps pass on. */
export const ECDH_SECRET_BYTES = 32;
export const KEY_INFO_LABEL = 'WebPush: info';
export const CONTENT_KEY_INFO_LABEL = 'Content-Encoding: aes128gcm';
export const CONTENT_NONCE_INFO_LABEL = 'Content-Encoding: nonce';
/** Web Crypto asks for key lengths in bits. */
export const BITS_PER_BYTE = 8;

export const BREVO_SEND_URL = 'https://api.brevo.com/v3/smtp/email';
export const EMAIL_REQUEST_TIMEOUT_MS = 10_000;
/** The sender's display name unless `SENDER_NAME` says otherwise. */
export const DEFAULT_SENDER_NAME = 'Stamina';

export const MS_PER_SECOND = 1000;
/** The byte that ends a label in the key derivation strings (RFC 8291, "key_info"; RFC 8188, "cek_info"). */
export const NUL_BYTE = 0;
/** The Web Crypto algorithm parameters of the push channel: ECDH and ECDSA, both on P-256. */
export const ECDH_P256 = { name: 'ECDH', namedCurve: 'P-256' } as const;
export const ECDSA_P256 = { name: 'ECDSA', namedCurve: 'P-256' } as const;
export const ECDSA_SHA256 = { name: 'ECDSA', hash: 'SHA-256' } as const;
export const HKDF_SHA256 = { name: 'HKDF', hash: 'SHA-256' } as const;
export const AES_GCM = 'AES-GCM';

/** The protocols a web origin may have (local development is plain http). */
export const HTTP_PROTOCOL = /^https?:$/;
/** The content type of the Brevo API, request and answer. */
export const JSON_CONTENT_TYPE = 'application/json';

/** The log line of a reminder that threw: the error's class name only, never its message. */
export const REMINDER_ERROR_EVENT = 'reminder_error';
/** The `error_type` of a throw that is not an `Error`. */
export const UNKNOWN_ERROR_TYPE = 'unknown';
