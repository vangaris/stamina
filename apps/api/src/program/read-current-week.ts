import type { UserTx } from '../db/types.ts';
import { findCurrentWeek, readStoredWeeks } from './read-stored-weeks.ts';
import type { BlockRow, SessionRow } from './types.ts';

/**
 * The week of the user's Program that holds `today` (`YYYY-MM-DD`, UTC) with the Block it belongs
 * to and its current Sessions: the rows no other row supersedes, so a revision shows and the
 * revision it replaced does not. Before the first week starts (the reveal week begins the day
 * after it is made) it is the earliest stored week. When two Blocks hold a week from the same
 * day, the later Block's wins. `null` before the Program exists. Reads as the app role, so
 * row-level security keeps it to the user's own rows.
 */
export async function readCurrentWeek(
  tx: UserTx,
  userId: string,
  today: string,
): Promise<{ block: BlockRow; sessions: SessionRow[] } | null> {
  const found = findCurrentWeek(await readStoredWeeks(tx, userId), today);
  return found === null ? null : { block: found.block, sessions: found.sessions };
}
