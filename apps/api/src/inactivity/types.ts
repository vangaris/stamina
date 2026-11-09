import type { Locale } from '@stamina/i18n';
import type { EmailSender } from '../reminders/index.ts';

/** The fixed words of the warning email in one language. */
export interface InactivityCopy {
  subject: (params: InactivityCopyParams) => string;
  /** What happened and what will happen, with the date. */
  body: (params: InactivityCopyParams) => string;
  /** How to keep the account. */
  keep: string;
  /** The label before the link. */
  openApp: string;
  /** Why the person gets the email. */
  footer: string;
}

export interface InactivityCopyParams {
  /** The deletion date, already written out in the person's language. */
  date: string;
  /** The inactivity limit in months. */
  months: number;
}

/** The warning email as it is sent. */
export interface InactivityWarning {
  subject: string;
  text: string;
}

/**
 * Where the sign-in address of an account comes from. The real adapter reads Neon Auth's user
 * table; tests use a fake. The address is not stored in `app_user` on purpose: it lives with the
 * sign-in account only.
 */
export interface AccountEmailSource {
  /** The sign-in address of each of `userIds` that has one; the others are left out. Never throws for a missing schema or user. */
  emailsOf(userIds: readonly string[]): Promise<ReadonlyMap<string, string>>;
}

export interface InactivitySweepDeps {
  emailSource: AccountEmailSource;
  emailSender: EmailSender;
  /** The instant of the run. */
  now: Date;
  /** The web app's origin; the email links to it, or carries no link without it. */
  webOrigin?: string;
}

/** What one sweep did, as counts only (nothing about who). */
export interface InactivitySweepResult {
  /** Warning emails sent and stamped. */
  warned: number;
  /** Due a warning but no sign-in address was found: not stamped, tried again next run. */
  noAddress: number;
  /** Due a warning, but it could not be sent (the send failed, threw, or no email channel is configured): not stamped, tried again next run. */
  failed: number;
  /** Accounts deleted with everything they own. */
  deleted: number;
}

/** An account due a warning, with the language of its profile. */
export interface WarningCandidate {
  userId: string;
  locale: Locale;
}

export interface InactivityCutoffs {
  /** Last active before this: due a warning (`INACTIVITY_LIMIT_MONTHS` minus the warning window of inactivity). */
  warnBefore: Date;
  /** Last active before this: past the limit, so deletable once warned. */
  deleteBefore: Date;
  /** Warned at or before this: the warning window has run out. */
  warnedBy: Date;
  /** The day a warning sent at `now` promises: `now` plus the warning window. */
  deletionDate: Date;
}
