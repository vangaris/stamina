/** The person already answered the week-4 prompt; it is asked once. */
export class Week4AlreadyAnsweredError extends Error {
  constructor() {
    super('The week-4 prompt was answered already.');
    this.name = 'Week4AlreadyAnsweredError';
  }
}
