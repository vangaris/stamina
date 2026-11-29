import { ChangeSetRejection, RecordStatus, type UndoChangeSetResult } from '@stamina/contracts';
import { SessionStatus, UNDO_WINDOW_HOURS, invertAdaptation } from '@stamina/domain';
import { and, asc, eq, inArray } from 'drizzle-orm';
import { lockUser } from '../db/lock-user.ts';
import {
  changeSet,
  changeSetItem,
  changeSetUndo,
  session,
  sessionExercise,
  sessionLog,
  setLog,
} from '../db/schema.ts';
import type { Db, UserTx } from '../db/types.ts';
import { withUser } from '../db/with-user.ts';
import { readProgram } from '../program/index.ts';
import { toChangeSet } from './to-change-set.ts';

const MS_PER_HOUR = 60 * 60 * 1000;

/**
 * Undoes the user's Change set, or says why not; `null` when the id is not theirs or does not
 * exist. An Undo is one more revision, never a delete: each Session the change made is replaced
 * by a new row that restores the Session it had replaced, in that Session's own Block and day. A
 * repeat of an Undo the server has changes nothing (`recorded: false`), even after the window.
 * Refused, with nothing stored, when more than `UNDO_WINDOW_HOURS` hours passed (`WindowPassed`),
 * a Session it made has logged sets or a finish (`SessionStarted`), or one of them was replaced
 * since by another change, or has no earlier Session to restore (`Changed`): so changes are
 * undone last in, first out. Runs under `lockUser`, in one transaction.
 */
export async function undoChangeSet(
  db: Db,
  userId: string,
  changeSetId: string,
  now: Date,
): Promise<UndoChangeSetResult | null> {
  const today = now.toISOString().slice(0, 10);
  return withUser(db, userId, async (tx): Promise<UndoChangeSetResult | null> => {
    await lockUser(tx, userId);
    const [found] = await tx
      .select({ row: changeSet, undoId: changeSetUndo.id })
      .from(changeSet)
      .leftJoin(changeSetUndo, eq(changeSetUndo.changeSetId, changeSet.id))
      .where(and(eq(changeSet.id, changeSetId), eq(changeSet.userId, userId)));
    if (found === undefined) return null;
    const program = () => readProgram(tx, userId, today);
    const rejected = async (reason: ChangeSetRejection): Promise<UndoChangeSetResult> => ({
      status: RecordStatus.Rejected,
      reason,
      program: await program(),
    });

    if (found.undoId !== null) {
      return {
        status: RecordStatus.Saved,
        recorded: false,
        changeSet: toChangeSet(found.row, true),
        program: await program(),
      };
    }
    if (now.getTime() - found.row.createdAt.getTime() > UNDO_WINDOW_HOURS * MS_PER_HOUR) {
      return rejected(ChangeSetRejection.WindowPassed);
    }

    const items = await tx
      .select({ refId: changeSetItem.refId })
      .from(changeSetItem)
      .where(eq(changeSetItem.changeSetId, changeSetId))
      .orderBy(asc(changeSetItem.sequence));
    const madeIds = items.map(({ refId }) => refId);
    const made =
      madeIds.length === 0
        ? []
        : await tx.select().from(session).where(inArray(session.id, madeIds));
    const madeById = new Map(made.map((row) => [row.id, row]));
    const ordered = madeIds.flatMap((id) => madeById.get(id) ?? []);

    if (ordered.length > 0) {
      const [started] = await tx
        .select({ id: setLog.id })
        .from(setLog)
        .where(inArray(setLog.sessionId, madeIds))
        .limit(1);
      const [finished] = await tx
        .select({ id: sessionLog.id })
        .from(sessionLog)
        .where(inArray(sessionLog.sessionId, madeIds))
        .limit(1);
      if (started !== undefined || finished !== undefined) {
        return rejected(ChangeSetRejection.SessionStarted);
      }
      const [replaced] = await tx
        .select({ id: session.id })
        .from(session)
        .where(inArray(session.supersedesId, madeIds))
        .limit(1);
      const previousIds = ordered.flatMap(({ supersedesId }) => supersedesId ?? []);
      if (replaced !== undefined || previousIds.length !== ordered.length) {
        return rejected(ChangeSetRejection.Changed);
      }
      await restoreSessions(tx, userId, ordered, previousIds);
    }

    await tx.insert(changeSetUndo).values({ changeSetId, userId, createdAt: now });
    return {
      status: RecordStatus.Saved,
      recorded: true,
      changeSet: toChangeSet(found.row, true),
      program: await program(),
    };
  });
}

/** Inserts, for each Session the change made, the new revision that replaces it with a copy of the one before. */
async function restoreSessions(
  tx: UserTx,
  userId: string,
  made: readonly (typeof session.$inferSelect)[],
  previousIds: readonly string[],
): Promise<void> {
  const previous = await tx
    .select()
    .from(session)
    .where(inArray(session.id, [...previousIds]));
  const previousById = new Map(previous.map((row) => [row.id, row]));
  const taken = await tx
    .select({ blockId: session.blockId, date: session.date, revision: session.revision })
    .from(session)
    .where(inArray(session.blockId, [...new Set(previous.map(({ blockId }) => blockId))]));
  const steps = invertAdaptation(
    made.map((row) => {
      const before = previousById.get(row.supersedesId!)!;
      return {
        sessionId: row.id,
        revision: row.revision,
        previous: { sessionId: before.id, blockId: before.blockId, date: before.date },
      };
    }),
    taken,
  );
  const exercises = await tx
    .select()
    .from(sessionExercise)
    .where(inArray(sessionExercise.sessionId, [...previousIds]))
    .orderBy(asc(sessionExercise.position));

  const newIds = steps.map(() => crypto.randomUUID());
  await tx.insert(session).values(
    steps.map((step, index) => {
      const before = previousById.get(step.restores)!;
      return {
        id: newIds[index]!,
        userId,
        blockId: step.blockId,
        weekInBlock: before.weekInBlock,
        date: before.date,
        weekday: before.weekday,
        focus: before.focus,
        minutes: before.minutes,
        status: SessionStatus.Planned,
        limited: before.limited,
        styleFallback: before.styleFallback,
        beta: before.beta,
        revision: step.revision,
        supersedesId: step.replaces,
        rulesVersion: before.rulesVersion,
        model: before.model,
        promptVersion: before.promptVersion,
        inputsHash: before.inputsHash,
      };
    }),
  );
  await tx.insert(sessionExercise).values(
    steps.flatMap((step, index) =>
      exercises
        .filter(({ sessionId }) => sessionId === step.restores)
        .map((exercise) => ({
          userId,
          sessionId: newIds[index]!,
          position: exercise.position,
          exerciseId: exercise.exerciseId,
          slot: exercise.slot,
          sets: exercise.sets,
          repMin: exercise.repMin,
          repMax: exercise.repMax,
          unit: exercise.unit,
          rir: exercise.rir,
          loadGuidance: exercise.loadGuidance,
          pickReason: exercise.pickReason,
        })),
    ),
  );
}
