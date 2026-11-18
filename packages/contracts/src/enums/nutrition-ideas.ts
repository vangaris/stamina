/**
 * The `ideas` query of `GET /nutrition`. Left out, the first open of a day may wait on the AI to
 * make the day's meal ideas. `Stored` answers at once with what is stored, or with the rules'
 * templates where nothing is, and makes no AI call; the app asks that first and the full read
 * after it, so Meals never waits on the model.
 */
export enum NutritionIdeas {
  Stored = 'stored',
}
