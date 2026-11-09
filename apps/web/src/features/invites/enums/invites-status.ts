/** Where the invite screen stands. */
export enum InvitesStatus {
  /** Reading the person's invites. */
  Loading = 'loading',
  /** The codes are on screen. */
  Ready = 'ready',
  /** No codes: the person is not active yet (no Session, Activity or Check-in) or withdrew the health-data consent. */
  NotYet = 'not-yet',
  /** The invites could not be read (they need a connection). */
  Failed = 'failed',
}
