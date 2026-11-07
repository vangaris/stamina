import { NutritionStatus } from '@stamina/contracts';
import type { AiGateway } from '../ai/index.ts';
import { lockUser } from '../db/lock-user.ts';
import type { Db } from '../db/types.ts';
import { withUser } from '../db/with-user.ts';
import {
  MEAL_IDEAS_PROMPT_VERSION,
  MEAL_IDEAS_TIME_BUDGET_MS,
  claimMealIdeaDay,
  generateMealIdeas,
  isMealIdeaDateOpen,
  isMealIdeaDayCurrent,
  releaseMealIdeaClaim,
  storeMealIdeaDay,
  toStoredIdea,
  type GeneratedMealIdeas,
} from '../meals/index.ts';
import { keptStoredIdeas } from './kept-stored-ideas.ts';
import { mealIdeasSpecOf } from './meal-ideas-spec.ts';
import { readNutritionSnapshot } from './read-nutrition-snapshot.ts';
import type { NutritionSnapshot, ReadyNutritionDay } from './types.ts';

/** Whether the day's stored ideas are missing, were made for other inputs, or never got stored. */
const isDue = (day: ReadyNutritionDay): boolean =>
  day.stored === undefined ||
  day.stored.claimedAt !== null ||
  !isMealIdeaDayCurrent(day.stored, day.targets.dayType, day.inputsHash);

/**
 * Meals for `date` with the day's AI ideas made when they are due. Due means: the date is
 * today, yesterday or tomorrow (UTC, from `now`; any other date gets the templates, no call and
 * no row), the AI is available, and the day has no stored ideas yet, or they were made for
 * another day type or other inputs (food setup, language, slot targets), or a claim on them was
 * left behind. Only the slots with no meal log are asked for; a slot with a log keeps what it
 * showed. Steps, so no transaction is held while the model answers: read (transaction); claim
 * the day (`claimMealIdeaDay`, one atomic statement); one AI call for those slots (no
 * transaction, `generateMealIdeas`); lock the user, read again and store (transaction).
 * Simultaneous opens of one day make one generation: only the request that wins the claim calls
 * the model, the others serve what is stored (templates while the winner is still working) and
 * never call it. A claim whose request died expires (`MEAL_IDEAS_CLAIM_TTL_MS`) and is taken
 * over. If the day type or inputs changed in between, nothing is stored and the new inputs get
 * their own call on the next read. The AI path stores a row even when no slot got an idea (the
 * model failed or kept breaking the rules), so a failing provider is not asked again on every
 * read; a person at their daily cap, the kill switch and the unavailable provider store nothing
 * (the claim is given up) and the templates are served, with no retry loop.
 */
export async function ensureMealIdeas(
  db: Db,
  gateway: AiGateway,
  userId: string,
  date: string,
  now: () => Date,
): Promise<NutritionSnapshot> {
  const at = now();
  const first = await withUser(db, userId, (tx) => readNutritionSnapshot(tx, userId, date, at));
  const { day } = first;
  if (
    day.status !== NutritionStatus.Ready ||
    !gateway.available ||
    !isMealIdeaDateOpen(at.toISOString().slice(0, 10), date) ||
    !isDue(day)
  ) {
    return first;
  }
  const open = day.slots.flatMap((_, index) => (day.statuses.has(index) ? [] : [index]));
  if (open.length === 0) return first;

  const claim = await withUser(db, userId, (tx) =>
    claimMealIdeaDay(tx, userId, date, {
      dayType: day.targets.dayType,
      inputsHash: day.inputsHash,
      slotCount: day.slots.length,
      at,
    }),
  );
  if (claim === null) {
    return withUser(db, userId, (tx) => readNutritionSnapshot(tx, userId, date, at));
  }

  let generated: GeneratedMealIdeas | null = null;
  try {
    const deadline = Date.now() + MEAL_IDEAS_TIME_BUDGET_MS;
    generated = await generateMealIdeas(
      gateway,
      userId,
      mealIdeasSpecOf(day, open),
      () => Date.now() < deadline,
    );
  } finally {
    if (generated === null) {
      await withUser(db, userId, (tx) => releaseMealIdeaClaim(tx, userId, date, claim));
    }
  }
  if (generated === null) return first;

  const made = generated;
  return withUser(db, userId, async (tx) => {
    await lockUser(tx, userId);
    const latest = await readNutritionSnapshot(tx, userId, date, at);
    const fresh = latest.day;
    if (
      fresh.status !== NutritionStatus.Ready ||
      fresh.inputsHash !== day.inputsHash ||
      fresh.targets.dayType !== day.targets.dayType ||
      fresh.stored?.claimedAt?.getTime() !== claim.at.getTime()
    ) {
      // The inputs moved on, or the claim was taken over: store nothing, give the claim up.
      await releaseMealIdeaClaim(tx, userId, date, claim);
      return latest;
    }

    const kept = keptStoredIdeas(fresh);
    await storeMealIdeaDay(tx, userId, date, {
      dayType: fresh.targets.dayType,
      inputsHash: fresh.inputsHash,
      ideas: fresh.slots.map((_, index) => {
        if (fresh.statuses.has(index)) return kept[index] ?? null;
        const idea = made.ideas.get(index);
        return idea === undefined ? null : toStoredIdea(idea);
      }),
      model: made.model,
      promptVersion: MEAL_IDEAS_PROMPT_VERSION,
      claimedAt: null,
    });
    return readNutritionSnapshot(tx, userId, date, at);
  });
}
