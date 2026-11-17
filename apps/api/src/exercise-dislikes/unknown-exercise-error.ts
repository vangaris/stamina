/** A disliked exercise that is not in the library: the request is refused and nothing is stored. */
export class UnknownExerciseError extends Error {
  constructor() {
    super('an exercise id is not in the library');
    this.name = 'UnknownExerciseError';
  }
}
