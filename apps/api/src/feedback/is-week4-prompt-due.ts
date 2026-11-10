import type { Db } from '../db/types.ts';
import { withUser } from '../db/with-user.ts';
import { readWeek4State } from './read-week4-state.ts';

/** Whether the week-4 prompt is due: `now` is in the person's days 22 to 28 and they have not answered. Shown until answered. */
export async function isWeek4PromptDue(db: Db, userId: string, now: Date): Promise<boolean> {
  const { inWindow, answered } = await withUser(db, userId, (tx) =>
    readWeek4State(tx, userId, now),
  );
  return inWindow && !answered;
}
