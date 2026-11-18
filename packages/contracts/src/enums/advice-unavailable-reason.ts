/**
 * Why there is no answer: no AI is switched on, the person used their calls for today (or the
 * month's budget is spent), or the model did not give a usable answer.
 */
export enum AdviceUnavailableReason {
  NotAvailable = 'not-available',
  Capped = 'capped',
  Failed = 'failed',
}
