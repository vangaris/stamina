import { DAYS_IN_WEEK, addDays, currentWeekStart } from '@stamina/domain';
import { and, asc, eq, notExists } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import { block, program, session } from '../db/schema.ts';
import type { UserTx } from '../db/types.ts';
import type { BlockRow, SessionRow } from './types.ts';

/** One stored week of the Program: its Block, the week of the Block, its first day and its current Sessions. */
export interface StoredWeekRef {
  block: BlockRow;
  weekInBlock: number;
  startsOn: string;
  sessions: SessionRow[];
}

/**
 * Every stored week of the user's Program, oldest first, each with its current Sessions: the rows
 * no other row supersedes, so a revision shows and the revision it replaced does not. A week whose
 * Sessions were all replaced does not appear, and neither does a week of an earlier Block that
 * starts on or after a later Block's first week. Empty before the Program
 * exists. Reads as the app role, so row-level security keeps it to the user's own rows.
 */
export async function readStoredWeeks(tx: UserTx, userId: string): Promise<StoredWeekRef[]> {
  const newer = alias(session, 'newer');
  const rows = await tx
    .select({ block, session })
    .from(program)
    .innerJoin(block, eq(block.programId, program.id))
    .innerJoin(session, eq(session.blockId, block.id))
    .where(
      and(
        eq(program.userId, userId),
        notExists(
          tx.select({ one: newer.id }).from(newer).where(eq(newer.supersedesId, session.id)),
        ),
      ),
    )
    .orderBy(asc(block.position), asc(session.weekInBlock), asc(session.date));

  const weeks = new Map<string, StoredWeekRef>();
  for (const row of rows) {
    const key = `${row.block.id}:${row.session.weekInBlock}`;
    const found = weeks.get(key);
    if (found === undefined) {
      weeks.set(key, {
        block: row.block,
        weekInBlock: row.session.weekInBlock,
        startsOn: addDays(row.block.startsOn, (row.session.weekInBlock - 1) * DAYS_IN_WEEK),
        sessions: [row.session],
      });
    } else {
      found.sessions.push(row.session);
    }
  }
  const all = [...weeks.values()];
  // A later Block replaces the weeks of an earlier one that start on or after its own first week
  // (a repeated week or restarted Block makes the old plan for those days obsolete); the rows stay
  // stored as history but are no longer part of the Program.
  const visible = all.filter(
    (week) =>
      !all.some(
        (other) => other.block.position > week.block.position && other.startsOn <= week.startsOn,
      ),
  );
  return visible.sort(
    (a, b) => a.startsOn.localeCompare(b.startsOn) || a.block.position - b.block.position,
  );
}

/**
 * The stored week that holds `today` (else the next to start, else the last), as `currentWeekStart`
 * says; when two Blocks hold a week from the same day the later Block's wins. `null` when no week
 * is stored. The one place that decides which week is current.
 */
export function findCurrentWeek(
  weeks: readonly StoredWeekRef[],
  today: string,
): StoredWeekRef | null {
  const start = currentWeekStart(
    weeks.map((week) => week.startsOn),
    today,
  );
  return start === null ? null : weeks.filter((week) => week.startsOn === start).at(-1)!;
}
