/** What the person is told after typing an idea, besides the Option it was mapped to. The value is the i18n key. */
export enum IdeaNotice {
  /** It did not match exactly one Option: pick one from the buttons. */
  PickOne = 'changeFlow.idea.pickOne',
  /** Pain, injury or illness wording: the fixed safe reply, with a pointer to the Check-in. */
  Safe = 'changeFlow.idea.safe',
  Offline = 'changeFlow.idea.offline',
  Failed = 'changeFlow.idea.failed',
}
