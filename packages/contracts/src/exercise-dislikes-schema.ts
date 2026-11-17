import { MAX_EXERCISE_DISLIKES } from '@stamina/domain';
import { z } from 'zod';
import { EXERCISE_ID_MAX_LENGTH } from './config.ts';

/**
 * The exercises a person does not want in their plan, as library ids. `PUT` replaces the whole
 * list (so a replay changes nothing) and every answer is the stored list, sorted. A dislike is a
 * preference: the engine never lets it block a Program or override a safety exclusion.
 */
export const exerciseDislikesSchema = z.object({
  exerciseIds: z
    .array(z.string().min(1).max(EXERCISE_ID_MAX_LENGTH))
    .max(MAX_EXERCISE_DISLIKES)
    .refine((ids) => new Set(ids).size === ids.length),
});
