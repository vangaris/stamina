/** A client-made feedback id already belongs to another person's feedback. */
export class FeedbackIdTakenError extends Error {
  constructor() {
    super('The feedback id is already taken.');
    this.name = 'FeedbackIdTakenError';
  }
}
