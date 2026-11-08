import { SenderUnavailableError } from './sender-unavailable-error.ts';
import type { PushSender } from './types.ts';

/**
 * No VAPID keys configured (the default): the sender run skips this channel, so a stored
 * subscription falls back to email and `GET /reminders` offers no key to subscribe with.
 */
export const unavailablePushSender: PushSender = {
  available: false,
  async send() {
    throw new SenderUnavailableError();
  },
};
