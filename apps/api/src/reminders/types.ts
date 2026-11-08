import type { webcrypto } from 'node:crypto';
import type { Locale } from '@stamina/i18n';
import type { reminder } from '../db/schema.ts';
import type { EmailOutcome } from './enums/email-outcome.ts';
import type { PushOutcome } from './enums/push-outcome.ts';

/** One bytes value Web Crypto accepts as `BufferSource`. */
export type Bytes = Uint8Array<ArrayBuffer>;

/** A key as Web Crypto holds it (a type-only import: the Worker bundle never sees `node:crypto`). */
export type WebCryptoKey = webcrypto.CryptoKey;

/** The fixed words of a reminder in one language. None of it comes from the person's data. */
export interface ReminderCopy {
  /** The notification's title. */
  title: string;
  /** The notification's body and the email's first line. */
  body: string;
  subject: string;
  /** The label before the link in the email. */
  openApp: string;
  /** Why the person gets the email. */
  footer: string;
}

/** A browser's Web Push subscription as the sender needs it. */
export interface PushTarget {
  /** The push service URL for this device. */
  endpoint: string;
  /** The browser's ECDH public key, base64url (`p256dh`). */
  p256dh: string;
  /** The subscription's 16-byte authentication secret, base64url (`auth`). */
  auth: string;
}

/** What the service worker shows: `url` is where a tap leads (relative to the web origin). */
export interface PushMessage {
  title: string;
  body: string;
  url: string;
}

/**
 * Sends one push message to one device. The real adapter is `createWebPushSender`; `unavailable`
 * (VAPID not configured) is skipped by the sender run, so a stored subscription then falls back to email.
 */
export interface PushSender {
  readonly available: boolean;
  send(target: PushTarget, message: PushMessage): Promise<PushOutcome>;
}

export interface EmailMessage {
  to: string;
  subject: string;
  text: string;
}

/** Sends one plain-text email. The real adapter is `createBrevoEmailSender`. */
export interface EmailSender {
  readonly available: boolean;
  send(message: EmailMessage): Promise<EmailOutcome>;
}

/** The two channels a reminder goes through. */
export interface ReminderSenders {
  push: PushSender;
  email: EmailSender;
}

/** What one sender run did, as counts only (nothing about who). `considered` is the sum of the rest. */
export interface ReminderRunResult {
  /** Enabled reminders looked at. */
  considered: number;
  sentPush: number;
  sentEmail: number;
  /** Not due, already checked in today, already sent, or nothing to send through. */
  skipped: number;
  /** A send was tried and every channel failed. */
  failed: number;
}

export interface SendDueRemindersOptions {
  /** The web app's origin; the email links to `<origin>/today`, or carries no link without it. */
  webOrigin?: string;
}

/** An enabled reminder as the sender run reads it: settings narrowed to set, the profile's language. */
export interface ScheduledReminder {
  userId: string;
  /** `HH:MM`. */
  localTime: string;
  timeZone: string;
  email: string | null;
  subscription: PushTarget | null;
  /** The local day the last reminder was claimed for, `YYYY-MM-DD`. */
  lastSentOn: string | null;
  locale: Locale;
}

/** Everything one reminder says, in each form it is sent in. */
export interface ReminderMessage {
  push: PushMessage;
  email: { subject: string; text: string };
}

export interface WebPushSenderOptions {
  /** Base64url of the 65-byte uncompressed VAPID public key. */
  publicKey: string;
  /** Base64url of the 32-byte VAPID private key. */
  privateKey: string;
  /** `mailto:` or `https:` contact for the push services (RFC 8292). */
  subject: string;
  /** Defaults to `globalThis.fetch`; tests pass a stub. */
  fetch?: typeof globalThis.fetch;
  /** The clock the token's expiry reads. Defaults to the system clock. */
  now?: () => Date;
}

export interface BrevoEmailSenderOptions {
  apiKey: string;
  /** The verified Brevo sender address. */
  senderEmail: string;
  senderName: string;
  /** Defaults to `globalThis.fetch`; tests pass a stub. */
  fetch?: typeof globalThis.fetch;
}

/** One HKDF-SHA256 derivation (RFC 5869). */
export interface HkdfInput {
  /** The input keying material. */
  secret: Bytes;
  salt: Bytes;
  info: Bytes;
  /** How many bytes to derive. */
  length: number;
}

/** The inputs of one push message's encryption (RFC 8291, `aes128gcm`). */
export interface PushEncryptionInput {
  /** The message to seal. */
  payload: Bytes;
  /** The subscription's `p256dh`: the browser's ECDH public key, an uncompressed point. */
  userAgentPublicKey: Bytes;
  /** The subscription's `auth`: its 16 secret bytes. */
  authSecret: Bytes;
  /** 16 random bytes; drawn here unless given (tests pass the RFC's example). */
  salt?: Bytes;
  /** This message's ECDH key pair; made here unless given (tests pass the RFC's example). */
  senderKeys?: { privateKey: WebCryptoKey; publicKey: Bytes };
}

export interface VapidAuthorizationInput {
  /** The push service's origin (the token's `aud`). */
  audience: string;
  subject: string;
  /** Base64url public key, sent as the header's `k`. */
  publicKey: string;
  /** The ECDSA P-256 key the token is signed with. */
  signingKey: WebCryptoKey;
  now: Date;
}

/** The settings of the push channel after validation. Never logged. */
export interface PushConfig {
  publicKey: string;
  privateKey: string;
  subject: string;
}

/** The settings of the email channel after validation. Never logged. */
export interface EmailConfig {
  apiKey: string;
  senderEmail: string;
  senderName: string;
}

/** The reminder settings after validation: a channel with no settings is unavailable. */
export interface RemindersConfig {
  push?: PushConfig;
  email?: EmailConfig;
}

/** A stored reminder row. */
export type ReminderRow = typeof reminder.$inferSelect;
