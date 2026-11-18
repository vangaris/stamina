/** i18n keys of why there is no answer; the sheet shows them. */
export enum AdviceMessageKey {
  /** No AI is switched on. */
  NotAvailable = 'advice.unavailable.notAvailable',
  /** The person used their calls for today, or the month's budget is spent. */
  Capped = 'advice.unavailable.capped',
  /** The model gave no usable answer. */
  Failed = 'advice.unavailable.failed',
  Offline = 'advice.unavailable.offline',
}
