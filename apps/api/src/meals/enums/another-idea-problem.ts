/**
 * Why an AI answer for 'another idea' is refused beyond what `validateMealIdea` judges. A code
 * only (it goes to the call log's `detail`), never the answer's text.
 */
export enum AnotherIdeaProblem {
  /** The meal is the one the slot already shows: the same ingredients or the same title. */
  SameAsShown = 'same-as-shown',
}
