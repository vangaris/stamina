/** The parts of the Nutrition path. */
export enum NutritionSubpath {
  /** `PUT` saves the Unlock Meals setup. */
  Setup = 'setup',
  /** `PUT` replaces the foods the person does not want. */
  Dislikes = 'dislikes',
  /** `PUT` replaces the foods the person likes. */
  Likes = 'likes',
  /** `POST` asks for another idea for one meal slot. */
  AnotherIdea = 'another-idea',
}
