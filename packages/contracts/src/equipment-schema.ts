import { Equipment } from '@stamina/domain';
import { z } from 'zod';

/**
 * The equipment the person has, or an empty list for "not said". `PUT` replaces the whole list
 * (a replay changes nothing) and every answer is the stored list. The engine plans with it unless
 * that would leave a Session unfillable; a safety exclusion always wins.
 */
export const equipmentSchema = z.object({
  equipment: z
    .array(z.enum(Equipment))
    .max(Object.values(Equipment).length)
    .refine((list) => new Set(list).size === list.length, { message: 'equipment must be unique' }),
});
