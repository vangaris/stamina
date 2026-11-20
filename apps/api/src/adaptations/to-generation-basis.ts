import type { GenerateWeekInput, GenerationBasis } from '@stamina/domain';

/** What generated the Program, without the week asked for: `generateWeek` over it plus a day gives any later week. */
export function toGenerationBasis({
  goal,
  playDays,
  playVaries,
  playIntensity,
  trainingWeek,
  sport,
  mode,
  excludedAreas,
  equipment,
  library,
  likedExerciseIds,
  trainingStyle,
}: GenerateWeekInput): GenerationBasis {
  return {
    goal,
    playDays,
    playVaries,
    playIntensity,
    trainingWeek,
    sport,
    mode,
    excludedAreas,
    equipment,
    library,
    // Later weeks and a restarted Block plan from the same likes and style as the first week.
    ...(likedExerciseIds === undefined ? {} : { likedExerciseIds }),
    ...(trainingStyle === undefined ? {} : { trainingStyle }),
  };
}
