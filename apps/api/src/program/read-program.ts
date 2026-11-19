import type { ProgramWeek } from '@stamina/contracts';
import type { UserTx } from '../db/types.ts';
import { readStoredWeeks } from './read-stored-weeks.ts';
import { toProgramWeeks } from './read-program-weeks.ts';
import { currentWeekStart } from '@stamina/domain';

/**
 * The user's current week (the stored week that holds `today`, `YYYY-MM-DD` in UTC; the earliest
 * stored week before the first one starts), or `null` before their Program exists: its current
 * Sessions only (`readStoredWeeks`), so a revision shows and the Session it replaced does not.
 * Reads as the app role, so row-level security keeps it to the user's own rows. The week's hard
 * Activity dates come from the profile as it is now. A Session with a finish record reads as
 * completed.
 */
export async function readProgram(
  tx: UserTx,
  userId: string,
  today: string,
): Promise<ProgramWeek | null> {
  const weeks = await readStoredWeeks(tx, userId);
  const start = currentWeekStart(
    weeks.map((week) => week.startsOn),
    today,
  );
  if (start === null) return null;
  const current = weeks.filter((week) => week.startsOn === start).at(-1)!;
  const [week] = await toProgramWeeks(tx, userId, [current]);
  return week ?? null;
}
