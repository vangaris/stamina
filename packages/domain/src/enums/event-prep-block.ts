/** Why a tournament cannot be prepared for. Safety first: each of these stops the reshape. */
export enum EventPrepBlock {
  /** Limited mode caps the work already; prep never adds to it. */
  Limited = 'limited',
  /** Nutrition is off after Screening, so the plan does not push toward a performance day. */
  NutritionOff = 'nutrition-off',
  /** Training is paused (a stop flag) or the rules cannot run for the person. */
  Paused = 'paused',
  /** The event is today or past, or too close for a taper to make sense. */
  TooLate = 'too-late',
}
