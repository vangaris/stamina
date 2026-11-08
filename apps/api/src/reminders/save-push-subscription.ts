import type { PushSubscriptionJson, ReminderState } from '@stamina/contracts';
import { sql } from 'drizzle-orm';
import { lockUser } from '../db/lock-user.ts';
import { reminder } from '../db/schema.ts';
import type { Db } from '../db/types.ts';
import { withUser } from '../db/with-user.ts';
import { toReminderState } from './to-reminder-state.ts';

/**
 * Registers this device for push, replacing an earlier registration. It does not need saved
 * settings: with none, only the device is stored (`reminder` stays null in the answer) and nothing
 * is sent until the settings say so. Runs under `lockUser`.
 */
export async function savePushSubscription(
  db: Db,
  userId: string,
  subscription: PushSubscriptionJson,
  vapidPublicKey: string | null,
): Promise<ReminderState> {
  const push = {
    pushEndpoint: subscription.endpoint,
    pushP256dh: subscription.keys.p256dh,
    pushAuth: subscription.keys.auth,
  };
  const [row] = await withUser(db, userId, async (tx) => {
    await lockUser(tx, userId);
    return tx
      .insert(reminder)
      .values({ userId, ...push })
      .onConflictDoUpdate({ target: reminder.userId, set: { ...push, updatedAt: sql`now()` } })
      .returning();
  });
  return toReminderState(row, vapidPublicKey);
}
