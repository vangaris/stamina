/** The parts of the Nutrition path. */
export enum NutritionSubpath {
  /** `PUT` saves the Unlock Meals setup. */
  Setup = 'setup',
  /** `POST` asks for another idea for one meal slot. */
  AnotherIdea = 'another-idea',
}
