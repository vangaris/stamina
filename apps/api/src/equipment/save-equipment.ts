import type { EquipmentChoice } from '@stamina/contracts';
import { eq, sql } from 'drizzle-orm';
import { lockUser } from '../db/lock-user.ts';
import { profile } from '../db/schema.ts';
import type { Db } from '../db/types.ts';
import { withUser } from '../db/with-user.ts';
import { NoProfileError } from '../training-style/index.ts';

/**
 * Replaces the equipment on the user's profile (an empty list means "not said"). Without a profile
 * it throws `NoProfileError` and stores nothing. The profile save never touches this column. Only
 * plans made after it use it. Under the user's lock, so a save and a Program generation never
 * interleave.
 */
export async function saveEquipment(
  db: Db,
  userId: string,
  { equipment }: EquipmentChoice,
): Promise<EquipmentChoice> {
  return withUser(db, userId, async (tx) => {
    await lockUser(tx, userId);
    const updated = await tx
      .update(profile)
      .set({ equipment, updatedAt: sql`now()` })
      .where(eq(profile.userId, userId))
      .returning({ equipment: profile.equipment });
    if (updated.length === 0) throw new NoProfileError();
    return { equipment: [...updated[0]!.equipment].sort() };
  });
}
