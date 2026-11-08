/** Where the reminder screen stands. */
export enum ReminderStatus {
  /** Reading the saved reminder. */
  Loading = 'loading',
  /** The settings are on screen. */
  Ready = 'ready',
  /** The saved reminder could not be read. */
  LoadFailed = 'load-failed',
}
