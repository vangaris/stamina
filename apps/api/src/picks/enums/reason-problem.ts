/** Why a pick's reason is refused, besides the shape the schema checks. */
export enum ReasonProblem {
  /** The reason contains a supplement, dose or medical-advice term (English or Greek list). */
  NeverAdvise = 'never-advise',
  /** The person's language is Greek and the reason has no Greek letter. */
  NotInLocale = 'not-in-locale',
}
