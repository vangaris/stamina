/** What the Your data screen shows. */
export enum YourDataView {
  /** The three things a person can do with their data, each with its explanation. */
  Overview = 'overview',
  /** Asking once more before the health-data consent is taken back. */
  ConfirmWithdraw = 'confirm-withdraw',
  /** Asking once more before everything is deleted. */
  ConfirmDelete = 'confirm-delete',
}
