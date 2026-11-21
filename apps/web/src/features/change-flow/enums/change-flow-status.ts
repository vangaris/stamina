/** Where the Change flow stands while it reads the Options. */
export enum ChangeFlowStatus {
  Loading = 'loading',
  Ready = 'ready',
  /** The rules offer nothing for this suggestion any more. */
  NoOptions = 'no-options',
  Failed = 'failed',
}
