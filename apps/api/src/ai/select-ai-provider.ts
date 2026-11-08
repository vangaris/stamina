import { createAnthropicProvider } from './create-anthropic-provider.ts';
import { createWorkersAiProvider } from './create-workers-ai-provider.ts';
import { AiProviderName } from './enums/ai-provider-name.ts';
import { unavailableAiProvider } from './provider.ts';
import type { AiConfig, AiProvider } from './types.ts';

/**
 * The one place a provider is chosen from validated settings (`loadAiConfig`): no settings
 * means the "unavailable" provider (rules and templates, no calls).
 */
export function selectAiProvider(config: AiConfig | undefined): AiProvider {
  switch (config?.provider) {
    case AiProviderName.WorkersAi:
      return createWorkersAiProvider({
        accountId: config.accountId,
        apiToken: config.apiToken,
        ...(config.model ? { model: config.model } : {}),
      });
    case AiProviderName.Anthropic:
      return createAnthropicProvider({
        apiKey: config.apiKey,
        ...(config.model ? { model: config.model } : {}),
      });
    case undefined:
      return unavailableAiProvider;
  }
}
