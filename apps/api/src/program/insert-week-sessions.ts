import { RULES_VERSION, SessionStatus, type GeneratedWeek } from '@stamina/domain';
import { session, sessionExercise } from '../db/schema.ts';
import type { UserTx } from '../db/types.ts';
import { FIRST_REVISION } from './config.ts';
import type { StoreWeekOptions } from './types.ts';

/**
 * Inserts one generated week into a Block: its Sessions (first revision, nothing done) and their
 * exercises. A Session the AI picked records its `model` and `prompt_version`, and each of its
 * exercises the model's reason; one the rules picked leaves all three null. A Session already
 * stored for that Block and day is left as it is, with its exercises, so storing the same week
 * twice changes nothing. Returns how many Sessions were new. The caller holds `lockUser`.
 */
export async function insertWeekSessions(
  tx: UserTx,
  userId: string,
  blockId: string,
  week: GeneratedWeek,
  { inputsHash, beta, pickInfo }: StoreWeekOptions,
): Promise<number> {
  const sessionIds = week.sessions.map(() => crypto.randomUUID());
  const inserted = await tx
    .insert(session)
    .values(
      week.sessions.map((planned, index) => ({
        id: sessionIds[index]!,
        userId,
        blockId,
        weekInBlock: week.weekInBlock,
        date: planned.date,
        weekday: planned.weekday,
        focus: planned.focus,
        minutes: planned.minutes,
        status: SessionStatus.Planned,
        limited: week.limited,
        styleFallback: week.styleFallback,
        beta,
        revision: FIRST_REVISION,
        supersedesId: null,
        rulesVersion: RULES_VERSION,
        model: pickInfo[index]?.model ?? null,
        promptVersion: pickInfo[index]?.promptVersion ?? null,
        inputsHash,
      })),
    )
    .onConflictDoNothing()
    .returning({ id: session.id });
  const newIds = new Set(inserted.map(({ id }) => id));

  const exerciseRows = week.sessions.flatMap((planned, index) =>
    newIds.has(sessionIds[index]!)
      ? planned.exercises.map((exercise, position) => ({
          userId,
          sessionId: sessionIds[index]!,
          position,
          exerciseId: exercise.exerciseId,
          slot: exercise.slot,
          sets: exercise.sets,
          repMin: exercise.repMin,
          repMax: exercise.repMax,
          unit: exercise.unit,
          rir: exercise.rir,
          loadGuidance: exercise.loadGuidance,
          pickReason: pickInfo[index]?.reasons.get(exercise.exerciseId) ?? null,
        }))
      : [],
  );
  if (exerciseRows.length > 0) await tx.insert(sessionExercise).values(exerciseRows);
  return newIds.size;
}
