/** Why no other idea was made for a slot. Nothing is stored for any of these. */
export enum AnotherIdeaRejection {
  /** The latest Screening turned Nutrition off. */
  NutritionOff = 'nutrition-off',
  /** The Unlock Meals setup is not saved (or there is no profile). */
  Locked = 'locked',
  /** The slot has a meal logged: the idea behind a logged meal never changes. */
  SlotLogged = 'slot-logged',
}
