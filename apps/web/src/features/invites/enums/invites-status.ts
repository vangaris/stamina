/** Where the invite screen stands. */
export enum InvitesStatus {
  /** Reading the person's invites. */
  Loading = 'loading',
  /** The codes are on screen. */
  Ready = 'ready',
  /** The person is not active yet: no codes until a first Session, Activity or Check-in. */
  NotYet = 'not-yet',
  /** The invites could not be read (they need a connection). */
  Failed = 'failed',
}
