import { appendFileSync, readFileSync } from 'node:fs';
import { loadExerciseLibrary } from '../src/exercises/node.ts';
import { createAnthropicProvider } from '../src/ai/index.ts';
import {
  MEAL_IDEAS_CASES_FILE,
  MEAL_IDEAS_REPORT_TITLE,
  SESSION_PICKS_CASES_FILE,
  SESSION_PICKS_REPORT_TITLE,
} from './config.ts';
import { EvalProvider } from './enums/eval-provider.ts';
import { evalCasesSchema } from './eval-case-schema.ts';
import { formatReport } from './format-report.ts';
import { harnessProvider } from './harness-provider.ts';
import { mealIdeasCasesSchema } from './meal-ideas-case-schema.ts';
import { meetsThreshold } from './meets-threshold.ts';
import { runMealIdeasEval } from './run-meal-ideas-eval.ts';
import { runSessionPicksEval } from './run-session-picks-eval.ts';
import type { EvalReport } from './types.ts';

/**
 * Runs both evaluation sets, Session picks and meal ideas: `pnpm --filter @stamina/api eval`. With
 * `ANTHROPIC_API_KEY` it asks the real model once per case and exits non-zero when fewer than 98 %
 * of first answers pass the validators in EITHER set; without it the offline harness answers, the
 * reports say so, and the exit is 0. Prints the reports and, under GitHub Actions, appends them to
 * the job summary.
 */
const apiKey = process.env.ANTHROPIC_API_KEY?.trim();
const provider = apiKey ? createAnthropicProvider({ apiKey }) : harnessProvider;

const reportOf = (run: Omit<EvalReport, 'provider' | 'measuresModel'>): EvalReport => ({
  provider: apiKey ? EvalProvider.Anthropic : EvalProvider.Harness,
  measuresModel: Boolean(apiKey),
  ...run,
});

const sessionPicks = reportOf(
  await runSessionPicksEval(
    evalCasesSchema.parse(JSON.parse(readFileSync(SESSION_PICKS_CASES_FILE, 'utf8'))),
    await loadExerciseLibrary(),
    provider,
  ),
);
const mealIdeas = reportOf(
  await runMealIdeasEval(
    mealIdeasCasesSchema.parse(JSON.parse(readFileSync(MEAL_IDEAS_CASES_FILE, 'utf8'))),
    provider,
  ),
);

const text = [
  formatReport(sessionPicks, SESSION_PICKS_REPORT_TITLE),
  formatReport(mealIdeas, MEAL_IDEAS_REPORT_TITLE),
].join('\n');
console.log(text);
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, text);
process.exit(meetsThreshold(sessionPicks) && meetsThreshold(mealIdeas) ? 0 : 1);
