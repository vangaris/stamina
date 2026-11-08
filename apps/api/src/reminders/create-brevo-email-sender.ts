import { BREVO_SEND_URL, EMAIL_REQUEST_TIMEOUT_MS, JSON_CONTENT_TYPE } from './config.ts';
import { DeliveryHeader } from './enums/delivery-header.ts';
import { EmailOutcome } from './enums/email-outcome.ts';
import type { BrevoEmailSenderOptions, EmailSender } from './types.ts';

/**
 * Plain-text email through Brevo's transactional API (`POST /v3/smtp/email`, header `api-key`).
 * The free plan sends 300 emails a day and needs no card; the sender address must be a verified
 * Brevo sender (`scripts/ops/brevo-setup.sh`). `send` never throws: any non-2xx answer, network
 * error or timeout is `Failed`, and neither the API key, the address nor the text reaches an
 * error or a log.
 */
export function createBrevoEmailSender({
  apiKey,
  senderEmail,
  senderName,
  fetch = globalThis.fetch,
}: BrevoEmailSenderOptions): EmailSender {
  return {
    available: true,
    async send({ to, subject, text }) {
      try {
        const response = await fetch(BREVO_SEND_URL, {
          method: 'POST',
          headers: {
            [DeliveryHeader.ApiKey]: apiKey,
            [DeliveryHeader.ContentType]: JSON_CONTENT_TYPE,
            [DeliveryHeader.Accept]: JSON_CONTENT_TYPE,
          },
          body: JSON.stringify({
            sender: { email: senderEmail, name: senderName },
            to: [{ email: to }],
            subject,
            textContent: text,
          }),
          signal: AbortSignal.timeout(EMAIL_REQUEST_TIMEOUT_MS),
        });
        await response.body?.cancel();
        return response.ok ? EmailOutcome.Sent : EmailOutcome.Failed;
      } catch {
        return EmailOutcome.Failed;
      }
    },
  };
}
