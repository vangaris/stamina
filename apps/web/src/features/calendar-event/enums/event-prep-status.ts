/** Where the Prepare sheet stands. */
export enum EventPrepStatus {
  Loading = 'loading',
  /** The draft is shown (or the reason there is none). */
  Ready = 'ready',
  LoadFailed = 'load-failed',
  Accepting = 'accepting',
  /** The reshape was accepted; the person can still undo it. */
  Accepted = 'accepted',
  Undone = 'undone',
}
