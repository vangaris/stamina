/** How the push service answered one push message. */
export enum PushOutcome {
  /** Accepted for delivery (any 2xx; the service answers 201). */
  Sent = 'sent',
  /** 404 or 410: the subscription no longer exists, so the stored one is dead. */
  Gone = 'gone',
  /** Any other answer, or none (a network error or timeout). The subscription may still be good. */
  Failed = 'failed',
}
