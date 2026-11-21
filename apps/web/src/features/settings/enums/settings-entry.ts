/** A screen Settings opens. The value names its i18n key (`settings.<value>.link`) and its test id. */
export enum SettingsEntry {
  Reminders = 'reminders',
  Install = 'install',
  /** The foods the person does not want in their meals. */
  Food = 'food',
  /** The exercises the person does not want in their plan. */
  Exercises = 'exercises',
  /** The exercises the person likes, which new plans prefer. */
  Likes = 'likes',
  /** How the person likes to train, which shapes the main lifts of new plans. */
  Style = 'style',
  /** The foods the person likes, which meal ideas lean toward. */
  FoodLikes = 'foodLikes',
  /** The equipment the person has, which new plans use. */
  Equipment = 'equipment',
  Safety = 'safety',
  Data = 'data',
  Invites = 'invites',
  /** A plain explanation of how the Program is built and adapted. */
  How = 'how',
}
