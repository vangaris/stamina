/** The parts of the Activities path. */
export enum ActivitySubpath {
  /** `GET` this week's Load against the 4-week average, with the week's Activities. */
  Week = 'week',
  /** `POST /activities/events` plans an Event (a match, competition or tournament) ahead of time. */
  Events = 'events',
  /** `POST /activities/{id}/cancel` takes an Event off the calendar. */
  Cancel = 'cancel',
  /** `GET /activities/{id}/prep` drafts the reshape toward a tournament; `POST` accepts it. */
  Prep = 'prep',
}
