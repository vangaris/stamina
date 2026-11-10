/** The parts of the feedback path. */
export enum FeedbackSubpath {
  /** `GET` whether the week-4 prompt is due for the person. */
  Prompt = 'prompt',
  /** `POST` the answers to the week-4 prompt. */
  Week4 = 'week4',
}
