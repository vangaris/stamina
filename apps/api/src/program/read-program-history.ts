import type { UserExport } from '@stamina/contracts';
import { asc, eq } from 'drizzle-orm';
import { block, program, session, sessionExercise } from '../db/schema.ts';
import type { UserTx } from '../db/types.ts';

/**
 * Every stored row of the user's Program, as the export shows it: the Program, all its Blocks,
 * every Session of every week with every revision (and the Session each replaced) and the
 * exercises of each, oldest first. Unlike `readProgram` it hides nothing, so the Session ids that
 * logged sets and finish records point at are all here. Reads as the app role (row-level security).
 */
export async function readProgramHistory(
  tx: UserTx,
  userId: string,
): Promise<UserExport['programHistory']> {
  const [programs, blocks, sessions, exercises] = await Promise.all([
    tx.select().from(program).where(eq(program.userId, userId)).orderBy(asc(program.createdAt)),
    tx.select().from(block).where(eq(block.userId, userId)).orderBy(asc(block.position)),
    tx
      .select()
      .from(session)
      .where(eq(session.userId, userId))
      .orderBy(asc(session.date), asc(session.revision)),
    tx
      .select()
      .from(sessionExercise)
      .where(eq(sessionExercise.userId, userId))
      .orderBy(asc(sessionExercise.position)),
  ]);

  return programs.map((programRow) => ({
    id: programRow.id,
    createdAt: programRow.createdAt.toISOString(),
    blocks: blocks
      .filter((blockRow) => blockRow.programId === programRow.id)
      .map((blockRow) => ({
        id: blockRow.id,
        position: blockRow.position,
        emphasis: blockRow.emphasis,
        startsOn: blockRow.startsOn,
        createdAt: blockRow.createdAt.toISOString(),
        sessions: sessions
          .filter((sessionRow) => sessionRow.blockId === blockRow.id)
          .map((sessionRow) => ({
            id: sessionRow.id,
            supersedesId: sessionRow.supersedesId,
            revision: sessionRow.revision,
            weekInBlock: sessionRow.weekInBlock,
            date: sessionRow.date,
            weekday: sessionRow.weekday,
            focus: sessionRow.focus,
            minutes: sessionRow.minutes,
            status: sessionRow.status,
            limited: sessionRow.limited,
            styleFallback: sessionRow.styleFallback,
            beta: sessionRow.beta,
            rulesVersion: sessionRow.rulesVersion,
            model: sessionRow.model,
            promptVersion: sessionRow.promptVersion,
            inputsHash: sessionRow.inputsHash,
            createdAt: sessionRow.createdAt.toISOString(),
            exercises: exercises
              .filter((row) => row.sessionId === sessionRow.id)
              .map((row) => ({
                position: row.position,
                exerciseId: row.exerciseId,
                slot: row.slot,
                sets: row.sets,
                repMin: row.repMin,
                repMax: row.repMax,
                unit: row.unit,
                rir: row.rir,
                loadGuidance: row.loadGuidance,
                pickReason: row.pickReason,
              })),
          })),
      })),
  }));
}
