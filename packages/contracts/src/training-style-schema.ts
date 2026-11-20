import { TrainingStyle } from '@stamina/domain';
import { z } from 'zod';

/**
 * How the person likes to train, or `null` for none. `PUT` replaces it and every answer is the
 * stored value. A style shapes the main-strength exercises of plans made after it; dislikes and
 * safety exclusions always win.
 */
export const trainingStyleSchema = z.object({ style: z.enum(TrainingStyle).nullable() });
