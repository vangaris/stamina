/** Why a Check-in Correction was not recorded. Nothing is stored for any of these. */
export enum CorrectCheckinRejection {
  /** The person has no Check-in for that day: there is nothing to correct (send a first Check-in instead). */
  NoCheckin = 'no-checkin',
  /** The day is more than `CHECKIN_CORRECTION_DAYS` days back. */
  TooOld = 'too-old',
}
