import { EmailOutcome } from '../../src/reminders/index.ts';
import type { EmailMessage, EmailSender } from '../../src/reminders/index.ts';

/** Decides how the fake email provider answers a message; the default is `Sent`. */
type EmailResponder = (message: EmailMessage) => EmailOutcome | Promise<EmailOutcome>;

/**
 * Stand-in for the email channel: records every message and answers as the test says, without
 * touching the network.
 */
export function createFakeEmailSender() {
  const sent: EmailMessage[] = [];
  let responder: EmailResponder = () => EmailOutcome.Sent;
  const sender: EmailSender = {
    available: true,
    async send(message) {
      sent.push(message);
      return responder(message);
    },
  };
  return {
    sender,
    /** Every message asked for, in order, whatever the answer was. */
    sent,
    /** Answers every following message with `answer`; no argument restores `Sent`. */
    respondWith: (answer?: EmailResponder) => {
      responder = answer ?? (() => EmailOutcome.Sent);
    },
    reset: () => {
      sent.length = 0;
      responder = () => EmailOutcome.Sent;
    },
  };
}
