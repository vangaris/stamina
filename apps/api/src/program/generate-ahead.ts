import {
  DAYS_IN_WEEK,
  TOP_UP_BELOW_WEEKS,
  WEEKS_AHEAD,
  WEEKS_IN_BLOCK,
  addDays,
  currentWeekStart,
  generateWeeksAhead,
  type Emphasis,
} from '@stamina/domain';
import { and, eq } from 'drizzle-orm';
import { block } from '../db/schema.ts';
import type { UserTx } from '../db/types.ts';
import { ProgramInputsStatus } from './enums/program-inputs-status.ts';
import { hashInputs } from './hash-inputs.ts';
import { insertWeekSessions } from './insert-week-sessions.ts';
import { readProgramInputs } from './read-program-inputs.ts';
import { readStoredWeeks } from './read-stored-weeks.ts';

/**
 * Keeps the Program's stored weeks `WEEKS_AHEAD` deep: when fewer than `TOP_UP_BELOW_WEEKS` weeks
 * are stored after the current one (`currentWeekStart` for the UTC day of `now`), it makes the
 * missing weeks by rules only (no AI call, so it works with no provider) and stores them after
 * the last stored week, crossing into a new Block when the last week was a Block's last. Each week
 * records the hash of the inputs it was made from. Safe to repeat: a week already stored for its
 * Block and day is left alone, and a second call with enough weeks stored does nothing. Returns
 * how many weeks it made; zero before the Program exists, when the engine cannot run for the
 * person now (no consent, Referred, a pause) or when the library cannot fill the next week (the
 * next call tries again), or when the next week is already over (a lapse). Never edits a stored
 * week. The caller holds `lockUser`.
 */
export async function generateAhead(tx: UserTx, userId: string, now: Date): Promise<number> {
  const weeks = await readStoredWeeks(tx, userId);
  const last = weeks.at(-1);
  if (last === undefined) return 0;
  const today = now.toISOString().slice(0, 10);
  const current = currentWeekStart(
    weeks.map((week) => week.startsOn),
    today,
  )!;
  const after = new Set(weeks.map((week) => week.startsOn).filter((start) => start > current)).size;
  if (after >= TOP_UP_BELOW_WEEKS) return 0;
  // A lapse (the next week is already over) is the RestartBlock Adaptation's to handle, not a
  // reason to store weeks nobody will train.
  const nextStartsOn = addDays(last.startsOn, DAYS_IN_WEEK);
  if (addDays(nextStartsOn, DAYS_IN_WEEK - 1) < today) return 0;

  const inputs = await readProgramInputs(tx, userId, now);
  if (inputs.status === ProgramInputsStatus.Refused) return 0;

  const lastPosition = Math.max(...weeks.map((week) => week.block.position));
  const continuesBlock = last.weekInBlock < WEEKS_IN_BLOCK;
  const weekInBlock = (last.weekInBlock % WEEKS_IN_BLOCK) + 1;
  const made = generateWeeksAhead({
    ...inputs.input,
    weekInBlock,
    startsOn: nextStartsOn,
    weeks: WEEKS_AHEAD - 1 - after,
    ...(continuesBlock ? { emphasis: last.block.emphasis } : {}),
  });

  const blocks = new Map<number, string>();
  for (const { blockOffset, week } of made) {
    let blockId = blocks.get(blockOffset);
    if (blockId === undefined) {
      blockId =
        continuesBlock && blockOffset === 0
          ? last.block.id
          : await findOrCreateBlock(
              tx,
              userId,
              last.block.programId,
              lastPosition + blockOffset + (continuesBlock ? 0 : 1),
              week.emphasis,
              addDays(week.startsOn, -(week.weekInBlock - 1) * DAYS_IN_WEEK),
            );
      blocks.set(blockOffset, blockId);
    }
    await insertWeekSessions(tx, userId, blockId, week, {
      inputsHash: await hashInputs({
        ...inputs.input,
        weekInBlock: week.weekInBlock,
        startsOn: week.startsOn,
      }),
      beta: inputs.beta,
      pickInfo: week.sessions.map(() => null),
    });
  }
  return made.length;
}

async function findOrCreateBlock(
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
