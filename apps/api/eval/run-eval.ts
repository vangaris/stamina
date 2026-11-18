import { appendFileSync, readFileSync } from 'node:fs';
import { loadExerciseLibrary } from '../src/exercises/node.ts';
import { loadAiConfig, selectAiProvider } from '../src/ai/index.ts';
import {
  ADVICE_CASES_FILE,
  ADVICE_REPORT_TITLE,
  EVAL_PROVIDER_OF,
  MEAL_IDEAS_CASES_FILE,
  MEAL_IDEAS_REPORT_TITLE,
  SESSION_PICKS_CASES_FILE,
  SESSION_PICKS_REPORT_TITLE,
} from './config.ts';
import { adviceCasesSchema } from './advice-case-schema.ts';
import { EvalProvider } from './enums/eval-provider.ts';
import { evalCasesSchema } from './eval-case-schema.ts';
import { formatReport } from './format-report.ts';
import { harnessProvider } from './harness-provider.ts';
import { mealIdeasCasesSchema } from './meal-ideas-case-schema.ts';
import { meetsThreshold } from './meets-threshold.ts';
import { runAdviceEval } from './run-advice-eval.ts';
import { runMealIdeasEval } from './run-meal-ideas-eval.ts';
import { runSessionPicksEval } from './run-session-picks-eval.ts';
import type { EvalReport } from './types.ts';

/**
 * Runs the three evaluation sets, Session picks, meal ideas and Advice: `pnpm --filter @stamina/api eval`. With
 * `AI_PROVIDER` set (and its credentials: see `docs/ai.md`) it asks the real model once per case
 * and exits non-zero when fewer than 98 % of first answers pass the validators in ANY set;
 * without it the offline harness answers, the reports say so, and the exit is 0. The reports
 * name the provider and the model. Prints the reports and, under GitHub Actions, appends them to
 * the job summary.
 */
const aiConfig = loadAiConfig(process.env);
const provider = aiConfig ? selectAiProvider(aiConfig) : harnessProvider;

const reportOf = (run: Omit<EvalReport, 'provider' | 'measuresModel'>): EvalReport => ({
  provider: aiConfig ? EVAL_PROVIDER_OF[aiConfig.provider] : EvalProvider.Harness,
  measuresModel: Boolean(aiConfig),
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

const advice = reportOf(
  await runAdviceEval(
    adviceCasesSchema.parse(JSON.parse(readFileSync(ADVICE_CASES_FILE, 'utf8'))),
    provider,
  ),
);

const text = [
  formatReport(sessionPicks, SESSION_PICKS_REPORT_TITLE),
  formatReport(mealIdeas, MEAL_IDEAS_REPORT_TITLE),
  formatReport(advice, ADVICE_REPORT_TITLE),
].join('\n');
console.log(text);
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, text);
process.exit(
  meetsThreshold(sessionPicks) && meetsThreshold(mealIdeas) && meetsThreshold(advice) ? 0 : 1,
);
