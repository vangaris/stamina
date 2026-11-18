/** What the sheet shows below the topic. */
export enum AdviceSheetStatus {
  /** The ready-made questions, waiting for a pick. */
  Idle = 'idle',
  /** A question was picked and the answer is on its way. */
  Loading = 'loading',
  /** The answer to the question asked. */
  Answered = 'answered',
  /** There is no answer to give right now; the text says so. */
  Unavailable = 'unavailable',
}
