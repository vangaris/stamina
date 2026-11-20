/** The i18n keys of what the Check-in card says about sending. */
export enum CheckinMessageKey {
  Saved = 'checkin.done.saved',
  Queued = 'checkin.done.queued',
  Failed = 'checkin.error.failed',
  /** The correction was not accepted: no Check-in that day, or the day is too far back. */
  CorrectionRefused = 'checkin.correct.refused',
}
