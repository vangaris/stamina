/** A training style was set before the person has a profile: nothing is stored. */
export class NoProfileError extends Error {
  constructor() {
    super('there is no profile to set a training style on');
    this.name = 'NoProfileError';
  }
}
