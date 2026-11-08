/** What one sender run did for one person's reminder. */
export enum ReminderOutcome {
  /** Not due, already checked in today, already sent, or no channel to send through. */
  Skipped = 'skipped',
  SentPush = 'sent-push',
  SentEmail = 'sent-email',
  /** A send was tried and every channel failed; the day's claim is given back for a retry. */
  Failed = 'failed',
}
