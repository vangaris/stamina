import type {
  NutritionSetup,
  NutritionState,
  NutritionStatus,
  SavedProfile,
} from '@stamina/contracts';
import type { DayTargets, MealIdea, MealLogStatus, SlotTargets } from '@stamina/domain';
import type { Locale } from '@stamina/i18n';
import type { profile } from '../db/schema.ts';
import type { MealIdeaDayRow } from '../meals/index.ts';

export type NutritionProfileRow = typeof profile.$inferSelect;

/** How a sport is named on a profile or an Activity; what its Sport Profile is looked up by. */
export type SportRef = SavedProfile['sport'];

/**
 * Everything Meals needs of one day before the ideas are settled: the person's food setup and
 * language, the day's targets and their split across the slots, the rules' template idea for each
 * slot, the latest status logged per slot and the ideas stored for the day (if any) with the
 * hash of what they would have to be made for now.
 */
export interface ReadyNutritionDay {
  status: NutritionStatus.Ready;
  date: string;
  locale: Locale;
  setup: NutritionSetup;
  targets: DayTargets;
  rateCheck: { deficitHalved: boolean; prompt: boolean };
  slots: SlotTargets[];
  templateIdeas: (MealIdea | null)[];
  statuses: Map<number, MealLogStatus>;
  inputsHash: string;
  stored: MealIdeaDayRow | undefined;
}

export type NutritionDay =
  { status: NutritionStatus.Off } | { status: NutritionStatus.Locked } | ReadyNutritionDay;

/** A day as read and what Meals shows for it, read in the same transaction. */
export interface NutritionSnapshot {
  day: NutritionDay;
  state: NutritionState;
}
