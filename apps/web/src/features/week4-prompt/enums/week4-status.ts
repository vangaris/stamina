/** Where the week-4 prompt card stands. */
export enum Week4Status {
  /** Finding out whether the prompt is due. */
  Loading = 'loading',
  /** Not due (or answered earlier, or put off for now): no card. */
  Hidden = 'hidden',
  /** The questions are on screen. */
  Asking = 'asking',
  /** The answers are being sent. */
  Sending = 'sending',
  /** The send failed; the answers are kept for another try. */
  Failed = 'failed',
  /** The answers were just sent: a thank-you instead of the questions. */
  Answered = 'answered',
}
