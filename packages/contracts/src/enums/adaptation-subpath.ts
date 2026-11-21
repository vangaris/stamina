/** The parts of an Adaptation's path after its id. */
export enum AdaptationSubpath {
  /** `POST` accepts the suggestion: the Program changes. */
  Accept = 'accept',
  /** `POST` declines it ("Keep my plan"): nothing changes. */
  Decline = 'decline',
  /** `GET` lists the Options the rules offer for the suggestion's trigger. */
  Options = 'options',
  /** `POST` reads a typed idea and answers which Option it means, if any. Nothing is stored. */
  Idea = 'idea',
}
