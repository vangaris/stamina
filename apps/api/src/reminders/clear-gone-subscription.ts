import { and, eq } from 'drizzle-orm';
import { reminder } from '../db/schema.ts';
import type { Db } from '../db/types.ts';

/** Forgets a device the push service says is gone, unless the person registered another since. */
export async function clearGoneSubscription(
  db: Db,
  userId: string,
  endpoint: string,
): Promise<void> {
  await db
    .update(reminder)
    .set({ pushEndpoint: null, pushP256dh: null, pushAuth: null })
    .where(and(eq(reminder.userId, userId), eq(reminder.pushEndpoint, endpoint)));
}
