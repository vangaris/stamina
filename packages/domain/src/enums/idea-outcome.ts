/** What a typed idea became. */
export enum IdeaOutcome {
  /** One of the offered Options; the person still confirms it. */
  Option = 'option',
  /** Keep the plan as it is. */
  Keep = 'keep',
  /** The idea did not match exactly one Option: the person picks one from the buttons. */
  PickOne = 'pick-one',
  /** Pain, injury or illness wording: a fixed safe reply and a pointer to the Check-in, never an Option. */
  Safe = 'safe',
}
