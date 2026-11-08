import type { ReminderState } from '@stamina/contracts';
import { eq } from 'drizzle-orm';
import { reminder } from '../db/schema.ts';
import type { Db } from '../db/types.ts';
import { withUser } from '../db/with-user.ts';
import { toReminderState } from './to-reminder-state.ts';

/** The user's reminder settings, whether a device is registered, and the key a browser subscribes with. */
export async function readReminders(
  db: Db,
  userId: string,
  vapidPublicKey: string | null,
): Promise<ReminderState> {
  const [row] = await withUser(db, userId, (tx) =>
    tx.select().from(reminder).where(eq(reminder.userId, userId)),
  );
  return toReminderState(row, vapidPublicKey);
}
