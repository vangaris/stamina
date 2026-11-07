/** Who answered an evaluation run. */
export enum EvalProvider {
  Anthropic = 'anthropic',
  WorkersAi = 'workers-ai',
  /** The offline stand-in used without `AI_PROVIDER`; it measures no model. */
  Harness = 'harness',
}
