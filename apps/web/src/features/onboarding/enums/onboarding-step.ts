/** The onboarding screens, in order. `Week` is skipped for people who only want food. */
export enum OnboardingStep {
  About = 'about',
  Sport = 'sport',
  /** How they play: days, usual time, intensity. */
  Play = 'play',
  Goal = 'goal',
  Week = 'week',
}
