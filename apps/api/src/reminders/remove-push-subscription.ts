import type { ReminderState } from '@stamina/contracts';
import { eq, sql } from 'drizzle-orm';
import { reminder } from '../db/schema.ts';
import type { Db } from '../db/types.ts';
import { withUser } from '../db/with-user.ts';
import { toReminderState } from './to-reminder-state.ts';

/** Removes the registered device; the reminder then goes by email. Nothing registered changes nothing. */
export async function removePushSubscription(
  db: Db,
  userId: string,
  vapidPublicKey: string | null,
): Promise<ReminderState> {
  const [row] = await withUser(db, userId, (tx) =>
    tx
      .update(reminder)
      .set({ pushEndpoint: null, pushP256dh: null, pushAuth: null, updatedAt: sql`now()` })
      .where(eq(reminder.userId, userId))
      .returning(),
  );
  return toReminderState(row, vapidPublicKey);
}
