import type { Db } from '../db/types.ts';
import { clearGoneSubscription } from './clear-gone-subscription.ts';
import { EmailOutcome } from './enums/email-outcome.ts';
import { PushOutcome } from './enums/push-outcome.ts';
import { ReminderOutcome } from './enums/reminder-outcome.ts';
import type { ReminderMessage, ReminderSenders, ScheduledReminder } from './types.ts';

/**
 * Sends one reminder by the channel rule: the registered device by push; when the push service says
 * it is gone the subscription is deleted, and any push that did not go falls back to the email
 * address in the same run. Without a device it is email when an address is stored. A channel whose
 * sender is unavailable is not tried. `Failed` means every channel that was tried failed.
 */
export async function deliverReminder(
  db: Db,
  senders: ReminderSenders,
  entry: ScheduledReminder,
  message: ReminderMessage,
): Promise<ReminderOutcome.SentPush | ReminderOutcome.SentEmail | ReminderOutcome.Failed> {
  if (entry.subscription !== null && senders.push.available) {
    const outcome = await senders.push.send(entry.subscription, message.push);
    if (outcome === PushOutcome.Sent) return ReminderOutcome.SentPush;
    if (outcome === PushOutcome.Gone) {
      await clearGoneSubscription(db, entry.userId, entry.subscription.endpoint);
    }
  }
  if (entry.email !== null && senders.email.available) {
    const outcome = await senders.email.send({ to: entry.email, ...message.email });
    if (outcome === EmailOutcome.Sent) return ReminderOutcome.SentEmail;
  }
  return ReminderOutcome.Failed;
}
