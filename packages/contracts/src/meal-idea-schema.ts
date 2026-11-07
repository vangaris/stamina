import { DayType, IdeaSource } from '@stamina/domain';
import { z } from 'zod';
import { MEAL_IDEA_NOTE_MAX_LENGTH, MEAL_IDEA_TITLE_MAX_LENGTH } from './config.ts';
import { foodIdSchema } from './meal-log-schema.ts';

const whole = z.number().int().min(0);

const portionsSchema = z.array(
  z.object({
    ingredientId: foodIdSchema,
    grams: z.number().int().min(1),
  }),
);

/**
 * The idea shown for one meal slot: a fixed template scaled to the slot's targets
 * (`source: template`, `templateId` set, no title or note: clients draw the dish's name from the
 * bundled data in the person's language, offline) or an AI idea (`source: ai`, no `templateId`,
 * its own `title` and one-sentence preparation `note` in the person's language). Ingredient names
 * and household measures are not sent: clients render them from the domain data. A client that
 * does not know an id draws no title or portion for it. Macros are always the server's own sums
 * over the portions. `source`, `title` and `note` have defaults (`template`, `null`, `null`) so a
 * Meals payload cached before AI ideas existed still parses.
 */
export const mealIdeaSchema = z.object({
  source: z.enum(IdeaSource).default(IdeaSource.Template),
  templateId: foodIdSchema.nullable(),
  title: z.string().min(1).max(MEAL_IDEA_TITLE_MAX_LENGTH).nullable().default(null),
  note: z.string().min(1).max(MEAL_IDEA_NOTE_MAX_LENGTH).nullable().default(null),
  portions: portionsSchema,
  kcal: whole,
  proteinG: whole,
  carbsG: whole,
  fatG: whole,
});

/**
 * One stored slot idea that deviates from what the rules compute: an AI idea in full, or the
 * template the person asked for with 'another idea' (scaled again to the slot on every read).
 */
export const storedMealIdeaSchema = z.discriminatedUnion('source', [
  z.object({
    source: z.literal(IdeaSource.Ai),
    title: z.string().min(1).max(MEAL_IDEA_TITLE_MAX_LENGTH),
    note: z.string().min(1).max(MEAL_IDEA_NOTE_MAX_LENGTH),
    portions: portionsSchema,
    kcal: whole,
    proteinG: whole,
    carbsG: whole,
    fatG: whole,
  }),
  z.object({ source: z.literal(IdeaSource.Template), templateId: foodIdSchema }),
]);

/**
 * The meal ideas stored for one day, in the data export. `ideas` has one entry per meal slot:
 * `null` where the slot shows the template the rules compute.
 */
export const exportedMealIdeaDaySchema = z.object({
  date: z.iso.date(),
  /** The day type the ideas were made for. */
  dayType: z.enum(DayType),
  ideas: z.array(storedMealIdeaSchema.nullable()),
  /** The model that made the AI ideas; `null` when none did. */
  model: z.string().nullable(),
  promptVersion: z.string(),
  /** How many of the day's AI 'another idea' taps were used. */
  anotherCount: whole,
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});
