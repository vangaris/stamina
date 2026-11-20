import { MAX_EXERCISE_LIKES } from '@stamina/domain';
import { z } from 'zod';
import { EXERCISE_ID_MAX_LENGTH } from './config.ts';

/**
 * The exercises a person likes, as library ids. `PUT` replaces the whole list (so a replay changes
 * nothing) and every answer is the stored list, sorted. A like is a preference: the engine ranks a
 * liked exercise ahead of otherwise equal candidates and never lets it override a safety exclusion
 * or a dislike. Liking an exercise removes it from the dislikes.
 */
export const exerciseLikesSchema = z.object({
  exerciseIds: z
    .array(z.string().min(1).max(EXERCISE_ID_MAX_LENGTH))
    .max(MAX_EXERCISE_LIKES)
    .refine((ids) => new Set(ids).size === ids.length),
});
