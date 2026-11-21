import type { EquipmentChoice } from '@stamina/contracts';
import { eq } from 'drizzle-orm';
import { profile } from '../db/schema.ts';
import type { Db, UserTx } from '../db/types.ts';
import { withUser } from '../db/with-user.ts';

/** The equipment saved on the profile inside a user transaction; empty when none or no profile. */
export async function readEquipmentValue(
  tx: UserTx,
  userId: string,
): Promise<EquipmentChoice['equipment']> {
  const [row] = await tx
    .select({ equipment: profile.equipment })
    .from(profile)
    .where(eq(profile.userId, userId));
  return [...(row?.equipment ?? [])].sort();
}

/** The signed-in user's equipment, sorted. */
export async function readEquipment(db: Db, userId: string): Promise<EquipmentChoice> {
  return { equipment: await withUser(db, userId, (tx) => readEquipmentValue(tx, userId)) };
}
