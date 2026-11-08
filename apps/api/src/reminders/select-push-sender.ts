import { createWebPushSender } from './create-web-push-sender.ts';
import type { PushConfig, PushSender } from './types.ts';
import { unavailablePushSender } from './unavailable-push-sender.ts';

/** The one place the push channel is chosen from validated settings: none means unavailable. */
export function selectPushSender(config: PushConfig | undefined): PushSender {
  return config === undefined ? unavailablePushSender : createWebPushSender(config);
}
