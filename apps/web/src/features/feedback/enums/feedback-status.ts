/** Where the feedback sheet stands. */
export enum FeedbackStatus {
  /** The person is writing. */
  Idle = 'idle',
  /** The note is being sent. */
  Sending = 'sending',
  /** The server has it. */
  Sent = 'sent',
  /** On this device, waiting for a connection. */
  Queued = 'queued',
  /** The send failed; the text is kept for another try. */
  Failed = 'failed',
}
