export enum ApiErrorCode {
  InternalError = 'internal_error',
  Unauthorized = 'unauthorized',
  /** The body is not JSON or does not match the contract. Never says which field, or what it held. */
  InvalidRequest = 'invalid_request',
  /** The Session is not the signed-in user's, or does not exist. The two are not told apart. */
  NotFound = 'not_found',
  /** A client-made record id already belongs to another Session, Activity or person. Not retryable. */
  IdTaken = 'id_taken',
  /** The latest Screening turned Nutrition off, so the request (a water log) is refused. Not retryable. */
  NutritionOff = 'nutrition_off',
  /** The health-data consent was withdrawn, so the health-data route is refused. Not retryable until the person consents again. */
  ConsentRequired = 'consent_required',
  /** The week-4 prompt was answered already (it is asked once). Not retryable. */
  AlreadyAnswered = 'already_answered',
  /** The week-4 prompt is answered only in the person's days 22 to 28. Not retryable now. */
  OutsideWindow = 'outside_window',
  /** A Calendar read asked for more than 42 days. Not retryable as it is. */
  CalendarRangeTooLarge = 'calendar_range_too_large',
}
