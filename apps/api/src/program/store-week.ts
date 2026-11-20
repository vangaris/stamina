import type { GeneratedWeek } from '@stamina/domain';
import { block, program } from '../db/schema.ts';
import type { UserTx } from '../db/types.ts';
import { FIRST_BLOCK_POSITION } from './config.ts';
import { insertWeekSessions } from './insert-week-sessions.ts';
import type { StoreWeekOptions } from './types.ts';

/**
 * Inserts the user's Program with its first Block, the week's Sessions and their exercises.
 * A Session the AI picked records its `model` and `prompt_version`, and each of its exercises the
 * model's reason; one the rules picked leaves all three null. The unique index on the user
 * makes a second Program fail, so the caller holds `lockUser` and reads first.
 */
export async function storeWeek(
  tx: UserTx,
  userId: string,
  week: GeneratedWeek,
  options: StoreWeekOptions,
): Promise<void> {
  const [programRow] = await tx.insert(program).values({ userId }).returning({ id: program.id });
  const [blockRow] = await tx
    .insert(block)
    .values({
      userId,
      programId: programRow!.id,
      position: FIRST_BLOCK_POSITION,
      emphasis: week.emphasis,
      startsOn: week.startsOn,
    })
    .returning({ id: block.id });
  await insertWeekSessions(tx, userId, blockRow!.id, week, options);
}
