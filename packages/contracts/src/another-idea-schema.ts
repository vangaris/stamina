import { MAX_MEALS_PER_DAY } from '@stamina/domain';
import { z } from 'zod';
import { AnotherIdeaRejection } from './enums/another-idea-rejection.ts';
import { AnotherIdeaStatus } from './enums/another-idea-status.ts';
import { nutritionMealSchema } from './nutrition-schema.ts';

/**
 * Asks for another idea for one meal slot of a day (the person's calendar day, default UTC
 * today). `slotIndex` is the slot's place in the day's list (0 is the first meal). Health data:
 * never logged.
 */
export const anotherIdeaSchema = z.object({
  date: z.iso.date().optional(),
  slotIndex: z
    .number()
    .int()
    .min(0)
    .max(MAX_MEALS_PER_DAY - 1),
});

/** `POST /nutrition/another-idea` answers `200` with the slot as it is now, or `422` with the reason. */
export const anotherIdeaResultSchema = z.discriminatedUnion('status', [
  z.object({ status: z.literal(AnotherIdeaStatus.Ok), meal: nutritionMealSchema }),
  z.object({ status: z.literal(AnotherIdeaStatus.Rejected), reason: z.enum(AnotherIdeaRejection) }),
]);
