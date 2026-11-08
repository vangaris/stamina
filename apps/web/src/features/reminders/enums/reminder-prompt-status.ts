/** Where the "Want a daily reminder?" card stands. */
export enum ReminderPromptStatus {
  /** Finding out whether to ask. */
  Loading = 'loading',
  /** Nothing to ask: a reminder exists, the person said not now, or the state could not be read. */
  Hidden = 'hidden',
  /** The question is on screen. */
  Asking = 'asking',
  /** "Yes" is being saved. */
  Saving = 'saving',
  /** The reminder is set. */
  Done = 'done',
  /** "Yes" could not be saved; the question stays for another try. */
  Failed = 'failed',
}
