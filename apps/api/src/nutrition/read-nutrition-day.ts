import { NutritionStatus } from '@stamina/contracts';
import { Goal, dayTargets, mealIdeas, rateCheck, slotTargets } from '@stamina/domain';
import { Locale } from '@stamina/i18n';
import { eq } from 'drizzle-orm';
import { readLoadAnchor } from '../activities/index.ts';
import { profile } from '../db/schema.ts';
import type { UserTx } from '../db/types.ts';
import { hashMealIdeasInputs, readMealIdeaDay } from '../meals/index.ts';
import { readLatestScreening } from '../safety/read-latest-screening.ts';
import { readMealStatuses } from './read-meal-statuses.ts';
import { readTrainingBlocks } from './read-training-blocks.ts';
import { readWeeklyWeights } from './read-weekly-weights.ts';
import { toNutritionSetup } from './to-nutrition-setup.ts';
import type { NutritionDay } from './types.ts';

/**
 * Reads what Meals needs of `date` (the person's calendar day, `YYYY-MM-DD`; `now` gives the UTC
 * year for age and the UTC day that anchors the weeks): `Off` while the latest Screening turned
 * Nutrition off (whatever was saved before), `Locked` while the Unlock Meals setup is not saved
 * (or there is no profile), otherwise the day's targets from the basis weight and the day's
 * training (`readTrainingBlocks`), the rate check over the weekly weights, the slots with the
 * rules' template idea for each, the latest status logged per slot and the stored ideas of the
 * day. Targets and template ideas are computed here on every read, so a changed Goal, schedule,
 * basis weight or food setting recalculates with no second step.
 */
export async function readNutritionDay(
  tx: UserTx,
  userId: string,
  date: string,
  now: Date,
): Promise<NutritionDay> {
  const [own] = await tx.select().from(profile).where(eq(profile.userId, userId));
  const screening = await readLatestScreening(tx, userId);
  if (screening?.nutritionOff) return { status: NutritionStatus.Off };

  const setup = own === undefined ? null : toNutritionSetup(own, own.goal === Goal.BodyComposition);
  if (own === undefined || setup === null) return { status: NutritionStatus.Locked };

  const today = now.toISOString().slice(0, 10);
  const anchor = await readLoadAnchor(tx, userId, today);
  const check = rateCheck(await readWeeklyWeights(tx, userId, anchor));
  const targets = dayTargets({
    sex: setup.sex,
    ageYears: now.getUTCFullYear() - own.birthYear,
    heightCm: setup.heightCm,
    weightKg: setup.weightKg,
    everydayActivity: setup.everydayActivity,
    bodyDirection: setup.bodyDirection,
    trainings: await readTrainingBlocks(tx, userId, own, date, today),
    deficitHalved: check.deficitHalved,
  });

  const slots = slotTargets(targets, setup.mealsPerDay);
  const locale = own.locale === Locale.El ? Locale.El : Locale.En;
  return {
    status: NutritionStatus.Ready,
    date,
    locale,
    setup,
    targets,
    rateCheck: { deficitHalved: targets.deficitHalved, prompt: check.prompt },
    slots,
    templateIdeas: mealIdeas({
      date,
      pattern: setup.eatingPattern,
      allergens: setup.allergens,
      dislikes: setup.dislikes,
      likes: setup.likes ?? [],
      effort: setup.cookingEffort,
      mealsPerDay: setup.mealsPerDay,
      targets,
    }),
    statuses: await readMealStatuses(tx, userId, date),
    inputsHash: await hashMealIdeasInputs({
      locale,
      pattern: setup.eatingPattern,
      effort: setup.cookingEffort,
      mealsPerDay: setup.mealsPerDay,
      allergens: setup.allergens,
      dislikes: setup.dislikes,
      slots,
    }),
    stored: await readMealIdeaDay(tx, userId, date),
  };
}
