/** Why a tournament is not reshaped for. Nothing is stored for any of these. */
export enum EventPrepRefusal {
  /** Limited mode caps the work already. */
  Limited = 'limited',
  /** Screening turned Nutrition off. */
  NutritionOff = 'nutrition-off',
  /** Training is paused or the rules cannot run for the person now. */
  Paused = 'paused',
  /** The event is today or past. */
  TooLate = 'too-late',
  /** This event was already prepared for and not undone. */
  AlreadyPrepared = 'already-prepared',
  /** The weeks need no change: nothing to ease off and nothing to add. */
  NothingToChange = 'nothing-to-change',
}
