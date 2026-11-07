import {
  AnotherIdeaRejection,
  AnotherIdeaStatus,
  NutritionStatus,
  type AnotherIdea,
  type AnotherIdeaResult,
  type NutritionState,
  type StoredMealIdea,
} from '@stamina/contracts';
import {
  IdeaSource,
  MEAL_ROTATION_EPOCH,
  anotherTemplate,
  daysBetween,
  eligibleTemplates,
} from '@stamina/domain';
import type { AiGateway } from '../ai/index.ts';
import { lockUser } from '../db/lock-user.ts';
import type { Db } from '../db/types.ts';
import { withUser } from '../db/with-user.ts';
import {
  MEAL_IDEAS_PROMPT_VERSION,
  MEAL_IDEAS_TIME_BUDGET_MS,
  generateMealIdeas,
  isMealIdeaDateOpen,
  refundAnotherSlot,
  storeMealIdeaDay,
  takeAnotherSlot,
  toStoredIdea,
  type GeneratedMealIdeas,
  type ShownMealIdea,
} from '../meals/index.ts';
import { ensureMealIdeas } from './ensure-meal-ideas.ts';
import { keptStoredIdeas } from './kept-stored-ideas.ts';
import { mealIdeasSpecOf } from './meal-ideas-spec.ts';
import { readNutritionSnapshot } from './read-nutrition-snapshot.ts';
import type { ReadyNutritionDay } from './types.ts';

const rejected = (reason: AnotherIdeaRejection): AnotherIdeaResult => ({
  status: AnotherIdeaStatus.Rejected,
  reason,
});

const mealOf = (state: NutritionState, slotIndex: number): AnotherIdeaResult => {
  if (state.status === NutritionStatus.Off) return rejected(AnotherIdeaRejection.NutritionOff);
  if (state.status === NutritionStatus.Locked) return rejected(AnotherIdeaRejection.Locked);
  const meal = state.meals[slotIndex];
  if (meal === undefined) throw new Error('the slot just changed is not in the day');
  return { status: AnotherIdeaStatus.Ok, meal };
};

/** The next template the person has not seen that day, for the slot; `null` when none fits. */
function nextTemplate(
  day: ReadyNutritionDay,
  shown: readonly (string | null)[],
  slotIndex: number,
) {
  const slot = day.slots[slotIndex]!;
  const template = anotherTemplate({
    candidates: eligibleTemplates(
      {
        pattern: day.setup.eatingPattern,
        allergens: day.setup.allergens,
        dislikes: day.setup.dislikes,
      },
      slot.slot,
    ),
    effort: day.setup.cookingEffort,
    dayNumber: daysBetween(MEAL_ROTATION_EPOCH, day.date),
    slotIndex,
    slotsOfKind: day.slots.filter(({ slot: kind }) => kind === slot.slot).length,
    taken: new Set(shown.filter((id): id is string => id !== null)),
    current: shown[slotIndex] ?? null,
  });
  return template === undefined
    ? null
    : ({ source: IdeaSource.Template, templateId: template.id } satisfies StoredMealIdea);
}

/**
 * Another idea for one meal slot of `input.date` (today, yesterday or tomorrow, UTC from `now`;
 * any other date is `null`, like a slot the day does not have), or why not. The day's ideas are
 * made first when due (`ensureMealIdeas`). A slot with a meal logged is refused
 * (`SlotLogged`): the idea behind a logged meal never changes. The first
 * `MEAL_IDEAS_ANOTHER_PER_DAY` taps of a day, per person and date, ask the AI for that slot alone
 * (same validators and retries as the day's call; the prompt names the ingredients now shown, and
 * an answer that is the same meal counts as refused); when the AI is unavailable, capped,
 * switched off or gives nothing valid, and for every later tap, the next eligible template is
 * served: never the dish the slot shows nor one another slot shows while another fits, rotating
 * from tap to tap. The slot of the day's three is taken in one atomic statement before the model
 * is asked, so simultaneous taps cannot exceed the limit; a tap that reached the AI keeps it
 * whether or not it gave an idea, one that never reached it (no provider, a cap, the kill switch)
 * gives it back. The choice is stored in the day's row (created if the day has none), so it
 * survives a reload and keeps the day's targets: a stored template is scaled again on every read.
 * Runs the model call outside a transaction and stores under `lockUser`.
 */
export async function anotherIdea(
  db: Db,
  gateway: AiGateway,
  userId: string,
  input: AnotherIdea & { date: string },
  now: () => Date,
): Promise<AnotherIdeaResult | null> {
  const at = now();
  const { slotIndex, date } = input;
  if (!isMealIdeaDateOpen(at.toISOString().slice(0, 10), date)) return null;
  const { day, state } = await ensureMealIdeas(db, gateway, userId, date, now);
  if (day.status !== NutritionStatus.Ready) return mealOf(state, slotIndex);
  if (day.slots[slotIndex] === undefined || state.status !== NutritionStatus.Ready) return null;
  if (day.statuses.has(slotIndex)) return rejected(AnotherIdeaRejection.SlotLogged);

  const shownIdea = state.meals[slotIndex]?.idea ?? null;
  const shown: ShownMealIdea | null =
    shownIdea === null
      ? null
      : {
          ingredientIds: new Set(shownIdea.portions.map(({ ingredientId }) => ingredientId)),
          title: shownIdea.title,
        };

  let generated: GeneratedMealIdeas | null = null;
  const tookSlot =
    gateway.available &&
    (await withUser(db, userId, (tx) =>
      takeAnotherSlot(tx, userId, date, {
        dayType: day.targets.dayType,
        inputsHash: day.inputsHash,
        slotCount: day.slots.length,
      }),
    ));
  if (tookSlot) {
    try {
      const deadline = Date.now() + MEAL_IDEAS_TIME_BUDGET_MS;
      generated = await generateMealIdeas(
        gateway,
        userId,
        { ...mealIdeasSpecOf(day, [slotIndex]), notThese: [...(shown?.ingredientIds ?? [])] },
        () => Date.now() < deadline,
        shown === null ? undefined : new Map([[slotIndex, shown]]),
      );
    } finally {
      if (generated === null) {
        await withUser(db, userId, (tx) => refundAnotherSlot(tx, userId, date));
      }
    }
  }
  const reachedAi = generated !== null;
  const aiIdea = generated?.ideas.get(slotIndex);

  let entry: StoredMealIdea | null = aiIdea === undefined ? null : toStoredIdea(aiIdea);
  const model = entry === null ? null : (generated?.model ?? null);
  if (entry === null) {
    entry = nextTemplate(
      day,
      state.meals.map(({ idea }) => idea?.templateId ?? null),
      slotIndex,
    );
  }
  if (entry === null && !reachedAi) return mealOf(state, slotIndex);

  return withUser(db, userId, async (tx) => {
    await lockUser(tx, userId);
    const fresh = await readNutritionSnapshot(tx, userId, date, at);
    if (fresh.day.status !== NutritionStatus.Ready) return mealOf(fresh.state, slotIndex);
    if (fresh.day.statuses.has(slotIndex)) return rejected(AnotherIdeaRejection.SlotLogged);

    const { stored } = fresh.day;
    const ideas = keptStoredIdeas(fresh.day);
    if (entry !== null) ideas[slotIndex] = entry;
    await storeMealIdeaDay(tx, userId, date, {
      dayType: fresh.day.targets.dayType,
      inputsHash: fresh.day.inputsHash,
      ideas,
      model: model ?? stored?.model ?? null,
      promptVersion:
        model === null
          ? (stored?.promptVersion ?? MEAL_IDEAS_PROMPT_VERSION)
          : MEAL_IDEAS_PROMPT_VERSION,
    });
    return mealOf((await readNutritionSnapshot(tx, userId, date, at)).state, slotIndex);
  });
}
