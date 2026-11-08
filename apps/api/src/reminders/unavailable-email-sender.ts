import { SenderUnavailableError } from './sender-unavailable-error.ts';
import type { EmailSender } from './types.ts';

/** No Brevo settings configured (the default): the sender run skips this channel. */
export const unavailableEmailSender: EmailSender = {
  available: false,
  async send() {
    throw new SenderUnavailableError();
  },
};
