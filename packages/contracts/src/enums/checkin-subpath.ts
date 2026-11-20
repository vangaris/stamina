/** The parts of the Check-ins path. */
export enum CheckinSubpath {
  /** `GET` the person's latest Check-in. */
  Latest = 'latest',
  /** `POST` a Correction of a day's Check-in. */
  Correct = 'correct',
}
