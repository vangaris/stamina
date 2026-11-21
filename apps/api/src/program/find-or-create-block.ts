import type { Emphasis } from '@stamina/domain';
import { and, eq } from 'drizzle-orm';
import { block } from '../db/schema.ts';
import type { UserTx } from '../db/types.ts';

/** The Block of a Program at a position, made when it does not exist yet (safe to repeat). */
export async function findOrCreateBlock(
  tx: UserTx,
  userId: string,
  programId: string,
  position: number,
  emphasis: Emphasis,
  startsOn: string,
): Promise<string> {
  const [created] = await tx
    .insert(block)
    .values({ userId, programId, position, emphasis, startsOn })
    .onConflictDoNothing()
    .returning({ id: block.id });
  if (created !== undefined) return created.id;
  const [existing] = await tx
    .select({ id: block.id })
    .from(block)
    .where(and(eq(block.programId, programId), eq(block.position, position)));
  return existing!.id;
}
