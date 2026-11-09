/** The week-4 prompt is answered only in the person's days 22 to 28. */
export class Week4ClosedError extends Error {
  constructor() {
    super('The week-4 prompt is not open.');
    this.name = 'Week4ClosedError';
  }
}
