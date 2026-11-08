import type {
  ExportedReminder,
  PushSubscriptionJson,
  ReminderSettings,
  ReminderState,
} from '@stamina/contracts';
import { FAKE_VAPID_PUBLIC_KEY } from '../config.ts';

/**
 * What the fake API remembers of reminders, with the server's rules: one settings row per person
 * (the last save wins) and one registered device (a new subscription replaces the old). The keys
 * of a subscription never leave it: the state only says whether a device is registered.
 */
export function createFakeReminders() {
  const settings = new Map<string, ReminderSettings>();
  const subscriptions = new Map<string, PushSubscriptionJson>();
  const stateOf = (userId: string): ReminderState => ({
    reminder: settings.get(userId) ?? null,
    pushSubscribed: subscriptions.has(userId),
    vapidPublicKey: FAKE_VAPID_PUBLIC_KEY,
  });
  return {
    state: stateOf,
    save(userId: string, next: ReminderSettings): ReminderState {
      settings.set(userId, next);
      return stateOf(userId);
    },
    subscribe(userId: string, subscription: PushSubscriptionJson): ReminderState {
      subscriptions.set(userId, subscription);
      return stateOf(userId);
    },
    unsubscribe(userId: string): ReminderState {
      subscriptions.delete(userId);
      return stateOf(userId);
    },
    /** The data export: the settings and whether a device is registered, never the keys; null before the first save. */
    exported(userId: string): ExportedReminder | null {
      const reminder = settings.get(userId);
      return reminder ? { ...reminder, pushSubscribed: subscriptions.has(userId) } : null;
    },
    /** Account deletion. */
    forget(userId: string): void {
      settings.delete(userId);
      subscriptions.delete(userId);
    },
  };
}
