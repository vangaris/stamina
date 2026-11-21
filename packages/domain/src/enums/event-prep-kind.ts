/** What prep did to one Session. */
export enum EventPrepKind {
  /** Built up a little in the weeks before the event: more sets on the main lifts, within the cap. */
  Build = 'build',
  /** Eased off in the days before the event: one set fewer and one more rep in reserve. */
  Taper = 'taper',
}
