import {
  Allergen,
  CookingEffort,
  EatingPattern,
  MAX_DISLIKE_LENGTH,
  MAX_DISLIKES,
  MAX_MEALS_PER_DAY,
  MIN_MEALS_PER_DAY,
} from '@stamina/domain';
import { Locale } from '@stamina/i18n';
import { z } from 'zod';

/**
 * One meal-idea case: a person-shaped day. The slot targets come from the day's totals through the
 * same domain function production uses, and the ingredient catalogue from the real vocabulary, so
 * a case says who the person eats as (language, pattern, effort, meals, allergens, dislikes) and
 * never goes stale when the ingredient list grows.
 */
export const mealIdeasCaseSchema = z.object({
  id: z.string().min(1),
  /** The person's language: the model writes the title and the note in it. */
  locale: z.enum(Locale),
  pattern: z.enum(EatingPattern),
  effort: z.enum(CookingEffort),
  mealsPerDay: z.number().int().min(MIN_MEALS_PER_DAY).max(MAX_MEALS_PER_DAY),
  /** The day's totals the slots split. */
  targets: z.object({
    proteinG: z.number().int().positive(),
    carbsG: z.number().int().positive(),
    energyKcal: z.number().int().positive(),
  }),
  allergens: z.array(z.enum(Allergen)),
  dislikes: z.array(z.string().min(1).max(MAX_DISLIKE_LENGTH)).max(MAX_DISLIKES),
});

export const mealIdeasCasesSchema = z
  .array(mealIdeasCaseSchema)
  .min(1)
  .refine((cases) => new Set(cases.map(({ id }) => id)).size === cases.length, 'case ids repeat');
