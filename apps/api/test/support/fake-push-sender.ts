import { PushOutcome } from '../../src/reminders/index.ts';
import type { PushMessage, PushSender, PushTarget } from '../../src/reminders/index.ts';

/** One push message the fake was asked to send. */
export interface SentPush {
  target: PushTarget;
  message: PushMessage;
}

/** Decides how the fake push service answers a device; the default is `Sent`. */
type PushResponder = (target: PushTarget) => PushOutcome | Promise<PushOutcome>;

/**
 * Stand-in for the push channel: records every message and answers as the test says (a device
 * that is gone, a service that fails), without touching the network.
 */
export function createFakePushSender() {
  const sent: SentPush[] = [];
  let responder: PushResponder = () => PushOutcome.Sent;
  const sender: PushSender = {
    available: true,
    async send(target, message) {
      sent.push({ target, message });
      return responder(target);
    },
  };
  return {
    sender,
    /** Every message asked for, in order, whatever the answer was. */
    sent,
    /** Answers every following message with `answer`; no argument restores `Sent`. */
    respondWith: (answer?: PushResponder) => {
      responder = answer ?? (() => PushOutcome.Sent);
    },
    reset: () => {
      sent.length = 0;
      responder = () => PushOutcome.Sent;
    },
  };
}
