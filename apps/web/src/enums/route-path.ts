export enum RoutePath {
  Root = '/',
  /** The old address of Today: it redirects to the Calendar, where the Day view holds Today. */
  Today = '/today',
  /** Day, Week and Month views of the Program, from `GET /calendar`. */
  Calendar = '/calendar',
  /** One Session by its id; the id is the `sessionId` param. */
  SessionDetail = '/session/:sessionId',
  Meals = '/meals',
  Progress = '/progress',
  Settings = '/settings',
  SettingsSafety = '/settings/safety',
  SettingsReminders = '/settings/reminders',
  /** The foods the person does not want in their meals. */
  SettingsFood = '/settings/food',
  /** The exercises the person does not want in their plan. */
  SettingsExercises = '/settings/exercises',
  SettingsLikes = '/settings/likes',
  SettingsStyle = '/settings/style',
  SettingsFoodLikes = '/settings/food-likes',
  SettingsEquipment = '/settings/equipment',
  /** How the Program is built and adapted, in plain words. */
  SettingsHow = '/settings/how',
  /** The person's own invite codes. */
  SettingsInvites = '/settings/invites',
  /** Export, withdraw health-data consent, delete everything. Open to anyone signed in, consent or not. */
  SettingsData = '/settings/data',
  SignIn = '/sign-in',
  Start = '/start',
  Onboarding = '/onboarding',
  Consent = '/consent',
  Screening = '/screening',
  Referred = '/referred',
  Paused = '/paused',
  Reveal = '/reveal',
  Week = '/week',
  InstallGuide = '/install',
  DevUi = '/dev/ui',
}
