import {
  ProfileStatus,
  RequestType,
  type AnotherIdeaRequest,
  type GetNutritionRequest,
  type LogMealRequest,
  type LogWaterRequest,
  type Mediator,
  type ProfileState,
  type Request,
  type SaveFoodDislikesRequest,
  type SaveFoodLikesRequest,
  type SaveNutritionSetupRequest,
} from '@stamina/app-core';
import {
  AnotherIdeaRejection,
  AnotherIdeaStatus,
  NutritionStatus,
  SaveNutritionSetupStatus,
  type AnotherIdea,
  type FoodDislikes,
  type FoodLikes,
  type LogMeal,
  type LogWater,
  type NutritionSetup,
  type NutritionState,
  type SaveNutritionSetupResult,
  type SavedProfile,
} from '@stamina/contracts';
import { TEMPLATES } from '@stamina/domain';
import { makeTemplateIdea } from './make-idea.ts';
import { makeReadyNutrition, LOCKED } from './make-ready-nutrition.ts';
import { makeSavedProfile } from './make-saved-profile.ts';

/** The person's clock in tests: midday on the day `makeReadyNutrition` is for. */
export const LOCAL_NOW = new Date(2026, 10, 7, 12);

/**
 * A mediator that answers the nutrition requests and the profile from what the test sets, and
 * records what was sent. A water log adds to the ready day's water and a meal log sets the slot's status, as the server would.
 */
export function createMockMediator() {
  const state = {
    nutrition: LOCKED as NutritionState,
    nutritionError: undefined as Error | undefined,
    /** Answers to the next reads, in order (a promise is one the test releases itself); then `nutrition` again. */
    nutritionAnswers: [] as (NutritionState | Error | Promise<NutritionState>)[],
    profile: { status: ProfileStatus.Present, profile: makeSavedProfile() } as ProfileState,
    /** Undefined: saving answers with the day ready for what was sent. */
    saveOutcome: undefined as SaveNutritionSetupResult | Error | undefined,
    waterError: undefined as Error | undefined,
    mealError: undefined as Error | undefined,
    anotherError: undefined as Error | undefined,
    dislikesError: undefined as Error | undefined,
    likesError: undefined as Error | undefined,
    /** Set: another idea answers with this rejection. */
    anotherRejection: undefined as AnotherIdeaRejection | undefined,
  };
  const requests: Request[] = [];
  const dates: string[] = [];
  /** Per read, whether it asked for stored ideas only (the quick first read of a screen). */
  const storedOnly: boolean[] = [];
  const setups: NutritionSetup[] = [];
  const waterLogs: LogWater[] = [];
  const mealLogs: LogMeal[] = [];
  const anotherRequests: AnotherIdea[] = [];
  const dislikeSaves: FoodDislikes[] = [];
  const likeSaves: FoodLikes[] = [];

  async function answer(request: Request): Promise<unknown> {
    switch (request.type) {
      case RequestType.GetNutrition:
        dates.push((request as GetNutritionRequest).date);
        storedOnly.push((request as GetNutritionRequest).storedIdeasOnly === true);
        if (state.nutritionError) throw state.nutritionError;
        if (state.nutritionAnswers.length > 0) {
          const next = state.nutritionAnswers.shift()!;
          if (next instanceof Error) throw next;
          return next;
        }
        return state.nutrition;
      case RequestType.GetProfile:
        return state.profile;
      case RequestType.SaveNutritionSetup: {
        const { setup } = request as SaveNutritionSetupRequest;
        setups.push(setup);
        if (state.saveOutcome instanceof Error) throw state.saveOutcome;
        if (state.saveOutcome) return state.saveOutcome;
        state.nutrition = makeReadyNutrition({ setup });
        return { status: SaveNutritionSetupStatus.Saved, nutrition: state.nutrition };
      }
      case RequestType.SaveFoodDislikes: {
        const { dislikes } = request as SaveFoodDislikesRequest;
        dislikeSaves.push(dislikes);
        if (state.dislikesError) throw state.dislikesError;
        if (state.nutrition.status === NutritionStatus.Ready) {
          state.nutrition = {
            ...state.nutrition,
            setup: { ...state.nutrition.setup, dislikes: dislikes.dislikes },
          };
        }
        return dislikes;
      }
      case RequestType.SaveFoodLikes: {
        const { likes } = request as SaveFoodLikesRequest;
        likeSaves.push(likes);
        if (state.likesError) throw state.likesError;
        if (state.nutrition.status === NutritionStatus.Ready) {
          state.nutrition = {
            ...state.nutrition,
            setup: { ...state.nutrition.setup, likes: likes.likes },
          };
        }
        return likes;
      }
      case RequestType.LogWater: {
        const { water } = request as LogWaterRequest;
        waterLogs.push(water);
        if (state.waterError) throw state.waterError;
        if (state.nutrition.status === NutritionStatus.Ready) {
          const { water: day } = state.nutrition;
          state.nutrition = { ...state.nutrition, water: { ...day, ml: day.ml + water.ml } };
        }
        return { id: water.id, date: water.date, ml: water.ml };
      }
      case RequestType.LogMeal: {
        const { meal } = request as LogMealRequest;
        mealLogs.push(meal);
        if (state.mealError) throw state.mealError;
        if (state.nutrition.status === NutritionStatus.Ready) {
          state.nutrition = {
            ...state.nutrition,
            meals: state.nutrition.meals.map((entry, index) =>
              index === meal.slotIndex ? { ...entry, status: meal.status } : entry,
            ),
          };
        }
        return { id: meal.id, date: meal.date, slotIndex: meal.slotIndex, status: meal.status };
      }
      case RequestType.AnotherIdea: {
        const { input } = request as AnotherIdeaRequest;
        anotherRequests.push(input);
        if (state.anotherError) throw state.anotherError;
        if (state.anotherRejection) {
          return { status: AnotherIdeaStatus.Rejected, reason: state.anotherRejection };
        }
        if (state.nutrition.status !== NutritionStatus.Ready) throw new Error('not ready');
        const day = state.nutrition;
        const shown = day.meals[input.slotIndex]?.idea?.templateId;
        // The next dish after the one shown, as the server rotates templates once AI is spent.
        const next = TEMPLATES.findIndex(({ id }) => id === shown) + 1;
        const idea = makeTemplateIdea(next);
        state.nutrition = {
          ...day,
          meals: day.meals.map((entry, index) =>
            index === input.slotIndex ? { ...entry, idea } : entry,
          ),
        };
        return { status: AnotherIdeaStatus.Ok, meal: state.nutrition.meals[input.slotIndex] };
      }
      default:
        throw new Error(`unexpected request ${request.type}`);
    }
  }

  const mediator = {
    send: async (request: Request) => {
      requests.push(request);
      return answer(request);
    },
  } as Mediator;

  function setProfile(profile: SavedProfile) {
    state.profile = { status: ProfileStatus.Present, profile };
  }

  return {
    mediator,
    state,
    requests,
    dates,
    storedOnly,
    setups,
    waterLogs,
    mealLogs,
    anotherRequests,
    dislikeSaves,
    likeSaves,
    setProfile,
  };
}
