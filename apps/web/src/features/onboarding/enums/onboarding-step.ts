/** The onboarding screens, in order. `Week`, `Style` and `Avoid` are skipped for food only. */
export enum OnboardingStep {
  About = 'about',
  Sport = 'sport',
  /** How they play: days, usual time, intensity. */
  Play = 'play',
  Goal = 'goal',
  Week = 'week',
  /** How they like to train; skippable. Only for people who train. */
  Style = 'style',
  /** Exercises to leave out of the plan; skippable. Only for people who train. */
  Avoid = 'avoid',
}
