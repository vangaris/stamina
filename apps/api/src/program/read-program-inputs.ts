import { ProgramRejection, SportKind } from '@stamina/contracts';
import {
  type GenerateWeekInput,
  addDays,
  ConsentPurpose,
  OLYMPIC_LIFTS_REVIEWED,
  equipmentForStyle,
  equipmentWithFallback,
  libraryForOlympicLifts,
  TrainingMode,
  libraryWithoutDislikes,
  mergeExcludedAreas,
} from '@stamina/domain';
import { eq, sql } from 'drizzle-orm';
import { exercise, profile } from '../db/schema.ts';
import { readExerciseDislikeIds } from '../exercise-dislikes/index.ts';
import { readExerciseLikeIds } from '../exercise-likes/index.ts';
import type { UserTx } from '../db/types.ts';
import { toExercise } from '../exercises/to-exercise.ts';
import { toSavedProfile } from '../profile/to-saved-profile.ts';
import { readGrantedPurposes } from '../safety/read-granted-purposes.ts';
import { readLatestScreening } from '../safety/read-latest-screening.ts';
import { toSavedScreening } from '../safety/to-saved-screening.ts';
import { readStopState } from '../stop-flags/read-stop-state.ts';
import { FIRST_WEEK_IN_BLOCK, START_DELAY_DAYS } from './config.ts';
import { ProgramInputsStatus } from './enums/program-inputs-status.ts';
import type { ProgramInputs } from './types.ts';
import { findProfileSport } from './find-profile-sport.ts';

const refused = (reason: ProgramRejection): ProgramInputs => ({
  status: ProgramInputsStatus.Refused,
  reason,
});

/**
 * Everything the engine reads for the signed-in user's first week, or why it cannot run.
 * The library is the person's without the exercises they dislike (`libraryWithoutDislikes`). Refusals, in order: no saved profile, missing consent or no Screening (`NotReady`); a Referred
 * Training mode (`Referred`); an unconfirmed pausing stop flag (`Paused`); food only (`NoTrainingWeek`). The week starts the day after
 * `now`, in UTC. The excluded areas are the Screening's plus those of reported new pain. Reads as the app role, so what the person may see is what the engine sees.
 */
export async function readProgramInputs(
  tx: UserTx,
  userId: string,
  now: Date,
): Promise<ProgramInputs> {
  const [profileRow] = await tx.select().from(profile).where(eq(profile.userId, userId));
  const screeningRow = await readLatestScreening(tx, userId);
  const granted = await readGrantedPurposes(tx, userId);
  const consented = Object.values(ConsentPurpose).every((purpose) => granted.includes(purpose));
  if (profileRow === undefined || screeningRow === undefined || !consented) {
    return refused(ProgramRejection.NotReady);
  }

  const screening = toSavedScreening(screeningRow);
  if (screening.trainingMode === TrainingMode.Referred) return refused(ProgramRejection.Referred);
  const stop = await readStopState(tx, userId);
  if (stop.pausing.length > 0) return refused(ProgramRejection.Paused);
  const saved = toSavedProfile(profileRow);
  if (saved.trainingWeek === undefined) return refused(ProgramRejection.NoTrainingWeek);

  const library = (
    await tx
      .select()
      .from(exercise)
      .orderBy(sql`${exercise.id} collate "C"`)
  ).map(toExercise);
  const plannable = libraryForOlympicLifts(library, OLYMPIC_LIFTS_REVIEWED);
  const style = profileRow.trainingStyle ?? null;
  // What the style usually means, until the person says what they have.
  const defaultKit = equipmentForStyle(style ?? undefined);
  const input: GenerateWeekInput = {
    goal: saved.goal,
    playDays: saved.playDays,
    playVaries: saved.playVaries,
    playIntensity: saved.playIntensity,
    trainingWeek: saved.trainingWeek,
    sport: await findProfileSport(tx, saved),
    mode: screening.trainingMode,
    excludedAreas: mergeExcludedAreas(screening.excludedAreas, stop),
    equipment: defaultKit,
    library: plannable,
    ...(style === null ? {} : { trainingStyle: style }),
    weekInBlock: FIRST_WEEK_IN_BLOCK,
    startsOn: addDays(now.toISOString().slice(0, 10), START_DELAY_DAYS),
  };
  // What the person has replaces the assumed kit, unless that would leave a Session unfillable.
  const equipment = equipmentWithFallback(
    { ...input, library: plannable },
    profileRow.equipment,
    defaultKit,
  );
  return {
    status: ProgramInputsStatus.Ready,
    beta: saved.sport.kind === SportKind.Other,
    sport: saved.sport.kind === SportKind.Launch ? saved.sport.sport : null,
    locale: saved.locale,
    // Plans and swaps use the library without the exercises the person dislikes, unless that
    // would leave a Session unfillable.
    input: {
      ...input,
      equipment,
      library: libraryWithoutDislikes(
        { ...input, equipment },
        plannable,
        await readExerciseDislikeIds(tx, userId),
      ),
      likedExerciseIds: await readExerciseLikeIds(tx, userId),
    },
  };
}
