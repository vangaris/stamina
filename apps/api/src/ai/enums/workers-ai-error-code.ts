/** Cloudflare API error codes the Workers AI adapter tells apart. */
export enum WorkersAiErrorCode {
  /** The daily free allocation of Neurons is used up (https://developers.cloudflare.com/workers-ai/platform/pricing/). */
  NeuronsExhausted = 4006,
}
