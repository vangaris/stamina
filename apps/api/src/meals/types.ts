import type {
  Allergen,
  CookingEffort,
  DayType,
  EatingPattern,
  MealIdea,
  SlotTargets,
  TemplateEligibilityInput,
} from '@stamina/domain';
import type { Locale } from '@stamina/i18n';
import type { z } from 'zod';
import type { mealIdeaDay } from '../db/schema.ts';
import type { mealIdeasAnswerSchema } from './meal-ideas-answer-schema.ts';

/** What the model returns, as the schema parses it. */
export type MealIdeasAnswer = z.infer<typeof mealIdeasAnswerSchema>;

/**
 * Everything the prompt may carry: the slots asked for with their targets, the eating pattern,
 * the cooking effort, the language, and the allergens and dislikes (which only ever become an
 * unlabelled avoid list and a filtered ingredient list), and, for 'another idea', the ingredient
 * ids of what the slot shows now (an unlabelled `notThese` list). Nothing else about the person
 * (no identity, age, sex, height, weight, Check-in, Screening, stop flag, date, Goal or day type)
 * has a field here, so nothing else can reach a prompt.
 */
export interface MealIdeasSpec {
  locale: Locale;
  pattern: EatingPattern;
  effort: CookingEffort;
  allergens: readonly Allergen[];
  dislikes: readonly string[];
  /** The slots to make ideas for; `slotIndex` is the slot's place in the day's list. */
  slots: readonly { slotIndex: number; target: SlotTargets }[];
  /** The ingredient ids of the idea the slot shows now, when asking for another one. */
  notThese?: readonly string[];
}

/** An idea already shown for a slot, which 'another idea' must not give again. */
export interface ShownMealIdea {
  ingredientIds: ReadonlySet<string>;
  /** The AI title it was shown with; `null` for a template. */
  title: string | null;
}

/** The AI ideas that passed validation, by slot index, and the model that made them. */
export interface GeneratedMealIdeas {
  ideas: ReadonlyMap<number, MealIdea>;
  /** The model of the attempt the ideas come from; `null` when no slot got an AI idea. */
  model: string | null;
}

/** What the day's ideas were made for, hashed into `inputs_hash`. */
export interface MealIdeasHashInput {
  locale: Locale;
  pattern: EatingPattern;
  effort: CookingEffort;
  mealsPerDay: number;
  allergens: readonly Allergen[];
  dislikes: readonly string[];
  slots: readonly SlotTargets[];
}

/** The meal ideas stored for one day (`meal_idea_day`); `ideas` has one entry per meal slot. */
export type MealIdeaDayRow = typeof mealIdeaDay.$inferSelect;

/**
 * What `storeMealIdeaDay` writes; `anotherCount` is kept as it is unless given, and the claim
 * stays unless `claimedAt: null` settles it.
 */
export type MealIdeaDayValues = Pick<
  MealIdeaDayRow,
  'dayType' | 'inputsHash' | 'ideas' | 'model' | 'promptVersion'
> & { anotherCount?: number; claimedAt?: null };

/** What a claim on a day's generation is made for. */
export interface MealIdeaClaimInput {
  dayType: DayType;
  inputsHash: string;
  slotCount: number;
  /** The request's clock; a claim older than `MEAL_IDEAS_CLAIM_TTL_MS` is dead. */
  at: Date;
}

/** A claim a request holds: when it was made and whether it created the day's row. */
export interface MealIdeaClaim {
  at: Date;
  created: boolean;
}

export interface ResolveMealIdeasInput extends TemplateEligibilityInput {
  /** The stored ideas of the day, if any. */
  stored: MealIdeaDayRow | undefined;
  dayType: DayType;
  inputsHash: string;
  slots: readonly SlotTargets[];
  /** What the rules compute for each slot. */
  templateIdeas: readonly (MealIdea | null)[];
  /** The slots the person has logged a meal for. */
  logged: ReadonlySet<number>;
}
