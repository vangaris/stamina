/** Why an Event left the calendar. */
export enum ActivityCancelReason {
  /** The person cancelled it. */
  Cancelled = 'cancelled',
  /** The person played that day and logged it, so the planned Event is done. */
  Played = 'played',
}
