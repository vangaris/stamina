/** Where an exercise's data comes from. Images never come from here: see `ImageLicence`. */
export enum ExerciseSource {
  /** https://github.com/yuhonas/free-exercise-db (public domain). */
  FreeExerciseDb = 'free-exercise-db',
  /** Written for Stamina (the Olympic lifts and their lead-ins), not taken from another dataset. */
  Stamina = 'stamina',
}
