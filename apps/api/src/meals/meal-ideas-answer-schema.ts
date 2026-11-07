import { MAX_MEALS_PER_DAY, MEAL_IDEA_MAX_UNITS, MEAL_IDEA_UNIT_STEP } from '@stamina/domain';
import {
  FOOD_ID_MAX_LENGTH,
  MEAL_IDEA_NOTE_MAX_LENGTH,
  MEAL_IDEA_TITLE_MAX_LENGTH,
} from '@stamina/contracts';
import { z } from 'zod';
import {
  MEAL_IDEAS_ANSWER_MAX_PORTIONS,
  MEAL_IDEAS_ANSWER_MAX_PROTEIN_G,
  MEAL_IDEAS_ANSWER_MAX_UNIT_INDEX,
} from './config.ts';

/**
 * What the model returns: one meal per slot asked for. A portion is a number of one household
 * unit of an ingredient (`unitIndex` picks it from that ingredient's `units` list in the prompt).
 * Whether the ids exist and are allowed, the allergens, the pattern, the dislikes, the text and
 * the protein are checked by the domain's `validateMealIdea`, not here: the schema only bounds
 * the shape and size of the answer.
 */
export const mealIdeasAnswerSchema = z.object({
  meals: z
    .array(
      z.object({
        slotIndex: z
          .number()
          .int()
          .min(0)
          .max(MAX_MEALS_PER_DAY - 1),
        title: z.string().max(MEAL_IDEA_TITLE_MAX_LENGTH),
        note: z.string().max(MEAL_IDEA_NOTE_MAX_LENGTH),
        proteinEstimateG: z.number().min(0).max(MEAL_IDEAS_ANSWER_MAX_PROTEIN_G),
        portions: z
          .array(
            z.object({
              ingredientId: z.string().min(1).max(FOOD_ID_MAX_LENGTH),
              units: z
                .number()
                .min(MEAL_IDEA_UNIT_STEP)
                .max(MEAL_IDEA_MAX_UNITS)
                .multipleOf(MEAL_IDEA_UNIT_STEP),
              unitIndex: z.number().int().min(0).max(MEAL_IDEAS_ANSWER_MAX_UNIT_INDEX),
            }),
          )
          .max(MEAL_IDEAS_ANSWER_MAX_PORTIONS),
      }),
    )
    .max(MAX_MEALS_PER_DAY),
});
