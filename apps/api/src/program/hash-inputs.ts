import { RULES_VERSION, type GenerateWeekInput } from '@stamina/domain';
import { canonicalJson } from './canonical-json.ts';
import { hashText } from './hash-text.ts';

const sorted = <T extends string>(values: readonly T[]): T[] => [...values].sort();

/**
 * SHA-256 (64 hex characters) of the engine's inputs, so a stored Session can say exactly what
 * made it. Only what the rules read goes in: the profile fields they use, the Sport Profile used,
 * the Training mode and the ids of excluded areas, equipment, library, the week asked for and the extra reps in reserve of a restarted Block and the exercises they like.
 * Never a Screening answer; the mode and the excluded-area ids are all that is derived from them.
 * Lists that the rules treat as sets are sorted first. Web Crypto, so it runs on Workers too.
 */
export async function hashInputs(input: GenerateWeekInput): Promise<string> {
  const canonical = canonicalJson({
    rulesVersion: RULES_VERSION,
    goal: input.goal,
    playDays: sorted(input.playDays),
    playVaries: input.playVaries,
    playIntensity: input.playIntensity,
    trainingWeek: {
      sessionsPerWeek: input.trainingWeek.sessionsPerWeek,
      sessionMinutes: input.trainingWeek.sessionMinutes,
      availableDays: sorted(input.trainingWeek.availableDays),
    },
    sport: input.sport,
    mode: input.mode,
    excludedAreas: sorted(input.excludedAreas),
    equipment: sorted(input.equipment),
    libraryIds: sorted(input.library.map((exercise) => exercise.id)),
    weekInBlock: input.weekInBlock,
    startsOn: input.startsOn,
    // Only a restarted Block asks for more reps in reserve, so every other week hashes as before.
    ...(input.rirBoost ? { rirBoost: input.rirBoost } : {}),
    // A style changes the picks (and the equipment above); no style hashes as before.
    ...(input.trainingStyle ? { trainingStyle: input.trainingStyle } : {}),
    // Likes change the picks, so they are part of what made a Session; none hashes as before.
    ...(input.likedExerciseIds?.length ? { likedExerciseIds: sorted(input.likedExerciseIds) } : {}),
  });
  return hashText(canonical);
}
