import type { ReminderSettings, ReminderState } from '@stamina/contracts';
import { sql } from 'drizzle-orm';
import { lockUser } from '../db/lock-user.ts';
import { reminder } from '../db/schema.ts';
import type { Db } from '../db/types.ts';
import { withUser } from '../db/with-user.ts';
import { toReminderState } from './to-reminder-state.ts';

/**
 * Saves the user's reminder settings (one row per person; the last save wins). The registered
 * device and the last day a reminder was sent are kept, unless the time or the time zone changed:
 * then the last day is forgotten, so a reminder at the new time can still go out today. Saving
 * never sends anything: the scheduled sender does, at the chosen time. Runs under `lockUser`.
 */
export async function saveReminders(
  db: Db,
  userId: string,
  settings: ReminderSettings,
  vapidPublicKey: string | null,
): Promise<ReminderState> {
  const [row] = await withUser(db, userId, async (tx) => {
    await lockUser(tx, userId);
    return tx
      .insert(reminder)
      .values({
        userId,
        enabled: settings.enabled,
        localTime: settings.time,
        timeZone: settings.timeZone,
        email: settings.email,
      })
      .onConflictDoUpdate({
        target: reminder.userId,
        set: {
          enabled: settings.enabled,
          localTime: settings.time,
          timeZone: settings.timeZone,
          email: settings.email,
          lastSentOn: sql`case when ${reminder.localTime} = ${settings.time} and ${reminder.timeZone} = ${settings.timeZone} then ${reminder.lastSentOn} else null end`,
          updatedAt: sql`now()`,
        },
      })
      .returning();
  });
  return toReminderState(row, vapidPublicKey);
}
