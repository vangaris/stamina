/** Why an Undo was not done. Nothing is stored for any of these. */
export enum ChangeSetRejection {
  /** A Session the change made has logged sets or a finish record: it was started, so it stays. */
  SessionStarted = 'session-started',
  /** Another change replaced a Session this one made (or the Program moved on in another way), so this one is no longer the last. */
  Changed = 'changed',
  /** More than `UNDO_WINDOW_HOURS` hours passed since the change was accepted. */
  WindowPassed = 'window-passed',
}
