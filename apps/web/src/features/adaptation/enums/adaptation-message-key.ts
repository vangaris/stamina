/** i18n keys the suggestion cards show; the components translate them. */
export enum AdaptationMessageKey {
  Title = 'adaptation.title',
  Accept = 'adaptation.accept',
  Decline = 'adaptation.decline',
  /** Opens the Change flow: choose how to make the change. */
  Choose = 'adaptation.choose',
  /** The plan changed since the suggestion was shown. */
  Stale = 'adaptation.stale',
  /** The decision is on this phone and goes out when the person is back online. */
  Queued = 'adaptation.queued',
  Failed = 'adaptation.failed',
  /** A change was made and can be undone. */
  Changed = 'adaptation.changed',
  Undo = 'adaptation.undo',
  Undone = 'adaptation.undone',
  /** An Undo was refused: a Session of the change was started. */
  UndoSessionStarted = 'adaptation.undoRefused.sessionStarted',
  /** An Undo was refused: another change replaced a Session of this one. */
  UndoChanged = 'adaptation.undoRefused.changed',
  /** An Undo was refused: the window passed. */
  UndoWindowPassed = 'adaptation.undoRefused.windowPassed',
}
