/** Why an AI meal idea is refused (`validateMealIdea`). Codes only; never the answer's text. */
export enum MealIdeaProblem {
  /** The draft is malformed: an amount out of range or a unit that the ingredient does not have. */
  Schema = 'schema',
  /** An ingredient id that is not in the vocabulary. */
  UnknownIngredient = 'unknown-ingredient',
  /** An ingredient that is not in the catalogue offered for this person. */
  NotAllowed = 'not-allowed',
  /** One ingredient appears twice. */
  Duplicate = 'duplicate',
  /** Fewer or more portions than a meal may have. */
  PortionCount = 'portion-count',
  /** An ingredient carries one of the person's allergens. */
  Allergen = 'allergen',
  /** An ingredient whose origin the eating pattern excludes, or whose name the title or note mentions. */
  Origin = 'origin',
  /** An ingredient that a dislike names. */
  Dislike = 'dislike',
  /** The title or note names an allergen of the person, or an ingredient left out for one. */
  AllergenText = 'allergen-text',
  /** The title or note names one of the person's dislikes. */
  DislikeText = 'dislike-text',
  /** The title or note contains a term the app never advises on. */
  NeverAdvise = 'never-advise',
  /** The recomputed protein is below the slot's tolerance. */
  ProteinLow = 'protein-low',
  /** The recomputed protein is above the slot's tolerance. */
  ProteinHigh = 'protein-high',
  /** The AI's own protein estimate is outside the slot's tolerance. */
  EstimateOff = 'estimate-off',
  /** The recomputed energy is outside the slot's kcal tolerance. */
  EnergyOff = 'energy-off',
  /** The title or the note is blank. */
  TextEmpty = 'text-empty',
}
