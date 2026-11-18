import type { MealIdeaProblem, MealSlot, PickProblem, SessionSlot } from '@stamina/domain';
import type { AiCallFailure } from '../src/ai/index.ts';
import type { Locale } from '@stamina/i18n';
import type { AdviceProblem } from '../src/advice/index.ts';
import type { ReasonProblem } from '../src/picks/index.ts';
import type { z } from 'zod';
import type { EvalProvider } from './enums/eval-provider.ts';
import type { evalCaseSchema } from './eval-case-schema.ts';
import type { adviceCaseSchema } from './advice-case-schema.ts';
import type { mealIdeasCaseSchema } from './meal-ideas-case-schema.ts';

/** One Session picks case: a person-shaped situation the Session picks prompt is built for. */
export type EvalCase = z.infer<typeof evalCaseSchema>;

/** One Advice case: a topic and a ready-made question the Advice prompt is built for. */
export type AdviceEvalCase = z.infer<typeof adviceCaseSchema>;

/** One meal-ideas case: a person-shaped day the meal-ideas prompt is built for. */
export type MealIdeasEvalCase = z.infer<typeof mealIdeasCaseSchema>;

/** How one case ended: a valid first answer, or the reason it was not. */
export interface CaseResult {
  id: string;
  locale: Locale;
  /** What the case varies on: the Session focus, the eating pattern, or the Advice topic. */
  group: string;
  /** `null` when the first answer passed the validators; else the problem or failure code. */
  failure: PickProblem | ReasonProblem | MealIdeaProblem | AdviceProblem | AiCallFailure | null;
  costMicroUsd: number;
}

/** What one evaluation set's runner returns. */
export interface EvalRun {
  results: CaseResult[];
  model: string;
  promptVersion: string;
}

export interface EvalReport {
  provider: EvalProvider;
  model: string;
  promptVersion: string;
  /** False for the offline harness provider: the pass rate then says nothing about a model. */
  measuresModel: boolean;
  results: CaseResult[];
}

/** The data block of a Session picks prompt, after its fixed instructions. */
export interface SessionPicksPromptData {
  locale: Locale;
  slots: { slot: SessionSlot; count: number; candidates: string[] }[];
}

/** The data block of an Advice prompt, after its fixed instructions. */
export interface AdvicePromptData {
  locale: Locale;
  topic: string;
  names: string[];
  related: string[];
}

/** The data block of a meal-ideas prompt, after its fixed instructions. */
export interface MealIdeasPromptData {
  locale: Locale;
  slots: {
    slotIndex: number;
    kind: MealSlot;
    proteinG: number;
    carbsG: number;
    kcal: number;
  }[];
  ingredients: {
    id: string;
    name: string;
    units: { index: number; name: string; grams: number }[];
  }[];
}
