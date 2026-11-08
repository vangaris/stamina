/** How the email provider answered one message. */
export enum EmailOutcome {
  /** Accepted for delivery (any 2xx). */
  Sent = 'sent',
  /** Any other answer, or none (a network error or timeout). */
  Failed = 'failed',
}
