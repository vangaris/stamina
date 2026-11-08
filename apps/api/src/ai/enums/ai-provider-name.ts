/** The `AI_PROVIDER` setting: which model vendor answers. Unset means none (rules and templates). */
export enum AiProviderName {
  /** Cloudflare Workers AI: free within 10,000 Neurons a day on the Workers Free plan (Phase A). */
  WorkersAi = 'workers-ai',
  /** Claude Haiku: paid, needs prepaid credits (Phase B). */
  Anthropic = 'anthropic',
}
