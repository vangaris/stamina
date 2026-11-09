/** The columns of the Logs CSV; the value is the header text. */
export enum LogsCsvColumn {
  Kind = 'kind',
  /** When the server stored the Log (ISO 8601, UTC). */
  LoggedAt = 'logged_at',
  /** The calendar day the Log is for, where it has one (Activities, meals, water). */
  Date = 'date',
  SessionId = 'session_id',
  ExerciseId = 'exercise_id',
  SetNumber = 'set_number',
  WeightKg = 'weight_kg',
  Reps = 'reps',
  Rpe = 'rpe',
  Minutes = 'minutes',
  Load = 'load',
  Sport = 'sport',
  Intensity = 'intensity',
  Hot = 'hot',
  SlotIndex = 'slot_index',
  MealStatus = 'meal_status',
  MealTemplate = 'meal_template',
  WaterMl = 'water_ml',
}
