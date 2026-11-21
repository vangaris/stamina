/** Where an Activity came from. */
export enum ActivitySource {
  /** The person logged it with "I played". */
  Manual = 'manual',
  /** The person planned it as an Event (a match, competition or tournament) and has not played it yet. */
  Event = 'event',
}
