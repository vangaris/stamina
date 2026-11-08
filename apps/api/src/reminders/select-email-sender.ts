import { createBrevoEmailSender } from './create-brevo-email-sender.ts';
import type { EmailConfig, EmailSender } from './types.ts';
import { unavailableEmailSender } from './unavailable-email-sender.ts';

/** The one place the email channel is chosen from validated settings: none means unavailable. */
export function selectEmailSender(config: EmailConfig | undefined): EmailSender {
  return config === undefined ? unavailableEmailSender : createBrevoEmailSender(config);
}
