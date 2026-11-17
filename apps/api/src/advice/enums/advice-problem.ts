/** Why an Advice answer was refused; logged as the call's short detail code, never the text. */
export enum AdviceProblem {
  /** The text holds a never-advise term (supplements, doses, conditions, cure or detox claims). */
  NeverAdvise = 'never-advise',
  /** The text states a number: every number comes from the rules. */
  Number = 'number',
  /** A Greek-language person got an answer with no Greek letter. */
  NotInLocale = 'not-in-locale',
}
