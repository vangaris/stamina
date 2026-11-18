import { readFileSync } from 'node:fs';
import { AdviceQuestion, AdviceTopicKind } from '@stamina/contracts';
import { MealIdeaProblem, PickProblem } from '@stamina/domain';
import { describe, expect, it } from 'vitest';
import { AiCallError, AiCallFailure, type AiProvider } from '../src/ai/index.ts';
import { EXERCISE_DATA_DIR, loadExerciseLibrary } from '../src/exercises/node.ts';
import { ADVICE_PROMPT_VERSION, AdviceProblem } from '../src/advice/index.ts';
import {
  ADVICE_CASES_FILE,
  ADVICE_REPORT_TITLE,
  MEAL_IDEAS_CASES_FILE,
  MEAL_IDEAS_REPORT_TITLE,
  SESSION_PICKS_CASES_FILE,
  SESSION_PICKS_REPORT_TITLE,
} from '../eval/config.ts';
import { adviceCasesSchema } from '../eval/advice-case-schema.ts';
import { evalCasesSchema } from '../eval/eval-case-schema.ts';
import { EvalProvider } from '../eval/enums/eval-provider.ts';
import { formatReport } from '../eval/format-report.ts';
import { harnessProvider } from '../eval/harness-provider.ts';
import { meetsThreshold } from '../eval/meets-threshold.ts';
import { passRate } from '../eval/pass-rate.ts';
import { mealIdeasCasesSchema } from '../eval/meal-ideas-case-schema.ts';
import { runAdviceEval } from '../eval/run-advice-eval.ts';
import { runMealIdeasEval } from '../eval/run-meal-ideas-eval.ts';
import { runSessionPicksEval } from '../eval/run-session-picks-eval.ts';
import { ReasonProblem } from '../src/picks/index.ts';
import type { EvalReport } from '../eval/types.ts';

const cases = evalCasesSchema.parse(JSON.parse(readFileSync(SESSION_PICKS_CASES_FILE, 'utf8')));
const library = await loadExerciseLibrary(EXERCISE_DATA_DIR);

const reportOf = async (provider: AiProvider, measuresModel: boolean): Promise<EvalReport> => {
  const run = await runSessionPicksEval(cases, library, provider);
  return { provider: EvalProvider.Harness, measuresModel, ...run };
};

describe('the evaluation set', () => {
  it('has English and Greek cases, and the library can build a Session for every one', async () => {
    expect(new Set(cases.map(({ locale }) => locale))).toEqual(new Set(['en', 'el']));
    const { results } = await reportOf(harnessProvider, false);
    expect(results).toHaveLength(cases.length);
  });

  it('passes every case for answers that take candidates, and says the harness measures no model', async () => {
    const report = await reportOf(harnessProvider, false);
    expect(passRate(report.results)).toBe(1);
    expect(meetsThreshold(report)).toBe(true);
    expect(formatReport(report, SESSION_PICKS_REPORT_TITLE)).toContain(
      'says nothing about a model',
    );
  });

  it('asks for Greek reasons in an EL case and English ones in an EN case', async () => {
    const sent: string[] = [];
    const recording: AiProvider = {
      available: true,
      async generateObject(request) {
        sent.push(request.prompt);
        return harnessProvider.generateObject(request);
      },
    };
    await reportOf(recording, false);
    expect(sent).toHaveLength(cases.length);
    cases.forEach(({ locale }, index) => {
      const prompt = sent[index]!;
      expect(prompt).toContain(`"locale":"${locale}"`);
      if (locale === 'el') {
        expect(prompt).toContain('written in Greek (ελληνικά)');
        expect(prompt).not.toContain('in English.');
      } else {
        expect(prompt).toContain('a reason of at most one short sentence, in English.');
        expect(prompt).not.toContain('Greek');
      }
    });
  });

  it('fails an EL case whose reason is not Greek, and an EN case is not held to Greek', async () => {
    const english: AiProvider = {
      available: true,
      async generateObject(request) {
        const { object, ...rest } = await harnessProvider.generateObject(request);
        const picks = (object as { picks: object[] }).picks.map((pick) => ({
          ...pick,
          reason: 'First candidate.',
        }));
        return { ...rest, object: { picks } as typeof object };
      },
    };
    const { results } = await reportOf(english, true);
    for (const result of results) {
      expect(result.failure).toBe(result.locale === 'el' ? ReasonProblem.NotInLocale : null);
    }
  });

  it('counts an invalid first answer as a failure with its problem, per locale', async () => {
    // Every answer repeats its first exercise in place of the second: a duplicate in the Session.
    const sloppy: AiProvider = {
      available: true,
      async generateObject(request) {
        const { object, ...rest } = await harnessProvider.generateObject(request);
        const picks = (object as { picks: { exerciseId: string }[] }).picks;
        const repeated = picks.map((pick, i) =>
          i === 1 ? { ...pick, exerciseId: picks[0]!.exerciseId } : pick,
        );
        return { ...rest, object: { picks: repeated } as typeof object };
      },
    };
    const report = await reportOf(sloppy, true);

    expect(
      report.results.every(
        ({ failure }) => failure === PickProblem.Duplicate || failure === PickProblem.NotACandidate,
      ),
    ).toBe(true);
    expect(passRate(report.results)).toBe(0);
    expect(meetsThreshold(report)).toBe(false);
    const text = formatReport(report, SESSION_PICKS_REPORT_TITLE);
    expect(text).toContain('NOT met');
    expect(text).toMatch(/\| en \| 6 \| 0 \| 0.0 % \|/);
  });

  it('counts a failed call as a failure with its cause and cost', async () => {
    const down: AiProvider = {
      available: true,
      async generateObject() {
        throw new AiCallError(AiCallFailure.Http, 'm', {
          inputTokens: 1,
          outputTokens: 1,
          costMicroUsd: 7,
        });
      },
    };
    const report = await reportOf(down, true);
    expect(
      report.results.every(({ failure, costMicroUsd }) => failure === 'http' && costMicroUsd === 7),
    ).toBe(true);
    expect(meetsThreshold(report)).toBe(false);
  });

  it('meets the bar at exactly 98 % and not below', () => {
    const results = (valid: number, total: number): EvalReport['results'] =>
      Array.from({ length: total }, (_, i) => ({
        id: String(i),
        locale: cases[0]!.locale,
        group: cases[0]!.focus,
        failure: i < valid ? null : PickProblem.WrongCount,
        costMicroUsd: 0,
      }));
    const base = {
      provider: EvalProvider.Anthropic,
      model: 'm',
      promptVersion: 'v',
      measuresModel: true,
    };
    expect(meetsThreshold({ ...base, results: results(49, 50) })).toBe(true);
    expect(meetsThreshold({ ...base, results: results(48, 50) })).toBe(false);
  });
});

const mealCases = mealIdeasCasesSchema.parse(
  JSON.parse(readFileSync(MEAL_IDEAS_CASES_FILE, 'utf8')),
);

const mealReportOf = async (provider: AiProvider, measuresModel: boolean): Promise<EvalReport> => {
  const run = await runMealIdeasEval(mealCases, provider);
  return { provider: EvalProvider.Harness, measuresModel, ...run };
};

/** The harness answer with its first meal changed by `change`. */
const tampered = (
  change: (meal: { title: string; proteinEstimateG: number }) => Record<string, unknown>,
): AiProvider => ({
  available: true,
  async generateObject(request) {
    const { object, ...rest } = await harnessProvider.generateObject(request);
    const meals = (object as { meals: { title: string; proteinEstimateG: number }[] }).meals;
    return {
      ...rest,
      object: {
        meals: meals.map((meal, i) => (i === 0 ? { ...meal, ...change(meal) } : meal)),
      } as typeof object,
    };
  },
});

describe('the meal ideas evaluation set', () => {
  it('has twelve English and Greek cases that vary pattern, effort, meals, allergens and dislikes', () => {
    expect(mealCases.filter(({ locale }) => locale === 'en')).toHaveLength(6);
    expect(mealCases.filter(({ locale }) => locale === 'el')).toHaveLength(6);
    expect(new Set(mealCases.map(({ pattern }) => pattern)).size).toBe(4);
    expect(new Set(mealCases.map(({ effort }) => effort)).size).toBe(2);
    expect(new Set(mealCases.map(({ mealsPerDay }) => mealsPerDay))).toEqual(new Set([3, 4, 5]));
    expect(mealCases.some(({ allergens }) => allergens.length > 0)).toBe(true);
    expect(mealCases.some(({ dislikes }) => dislikes.length > 0)).toBe(true);
  });

  it('passes every case for the offline harness, which says it measures no model', async () => {
    const report = await mealReportOf(harnessProvider, false);
    expect(report.results).toHaveLength(mealCases.length);
    expect(report.results.filter(({ failure }) => failure !== null)).toEqual([]);
    expect(meetsThreshold(report)).toBe(true);
    expect(formatReport(report, MEAL_IDEAS_REPORT_TITLE)).toContain(
      `## ${MEAL_IDEAS_REPORT_TITLE}`,
    );
  });

  it('counts an off-target protein estimate and a claim in the title as failures with their problem', async () => {
    const offTarget = await mealReportOf(
      tampered(() => ({ proteinEstimateG: 500 })),
      true,
    );
    expect(offTarget.results.every(({ failure }) => failure === MealIdeaProblem.EstimateOff)).toBe(
      true,
    );
    expect(meetsThreshold(offTarget)).toBe(false);

    const claim = await mealReportOf(
      tampered(() => ({ title: 'This cures everything' })),
      true,
    );
    expect(claim.results.every(({ failure }) => failure === MealIdeaProblem.NeverAdvise)).toBe(
      true,
    );
  });

  it('counts a failed call as a failure with its cause and cost', async () => {
    const down: AiProvider = {
      available: true,
      async generateObject() {
        throw new AiCallError(AiCallFailure.Http, 'm', {
          inputTokens: 1,
          outputTokens: 1,
          costMicroUsd: 7,
        });
      },
    };
    const report = await mealReportOf(down, true);
    expect(
      report.results.every(({ failure, costMicroUsd }) => failure === 'http' && costMicroUsd === 7),
    ).toBe(true);
    expect(meetsThreshold(report)).toBe(false);
  });
});

describe('the Advice evaluation set', () => {
  const adviceCases = adviceCasesSchema.parse(JSON.parse(readFileSync(ADVICE_CASES_FILE, 'utf8')));
  const run = (provider: AiProvider) => runAdviceEval(adviceCases, provider);

  it('has English and Greek cases that cover every topic kind and every question', () => {
    expect(new Set(adviceCases.map(({ locale }) => locale))).toEqual(new Set(['en', 'el']));
    expect(new Set(adviceCases.map(({ topic }) => topic))).toEqual(
      new Set(Object.values(AdviceTopicKind)),
    );
    expect(new Set(adviceCases.map(({ question }) => question))).toEqual(
      new Set(Object.values(AdviceQuestion)),
    );
  });

  it('passes every case for the offline harness, which says it measures no model', async () => {
    const report: EvalReport = {
      provider: EvalProvider.Harness,
      measuresModel: false,
      ...(await run(harnessProvider)),
    };

    expect(report.results).toHaveLength(adviceCases.length);
    expect(passRate(report.results)).toBe(1);
    expect(report.promptVersion).toBe(ADVICE_PROMPT_VERSION);
    expect(formatReport(report, ADVICE_REPORT_TITLE)).toContain('says nothing about a model');
  });

  it('counts a never-advise term, a number and an English answer for a Greek person as failures', async () => {
    const answering = (text: string): AiProvider => ({
      available: true,
      async generateObject(request) {
        const { object, ...rest } = await harnessProvider.generateObject(request);
        return { ...rest, object: { ...(object as object), answer: text } as never };
      },
    });

    const supplement = await run(answering('Take creatine before you train.'));
    const number = await run(answering('Do 3 sets and rest well.'));
    const english = await run(answering('Keep it simple and steady.'));

    expect(supplement.results.every(({ failure }) => failure === AdviceProblem.NeverAdvise)).toBe(
      true,
    );
    expect(number.results.every(({ failure }) => failure === AdviceProblem.Number)).toBe(true);
    const greek = english.results.filter(({ locale }) => locale === 'el');
    expect(greek.every(({ failure }) => failure === AdviceProblem.NotInLocale)).toBe(true);
    expect(
      english.results
        .filter(({ locale }) => locale === 'en')
        .every(({ failure }) => failure === null),
    ).toBe(true);
  });

  it('counts a failed call as a failure with its cause and cost', async () => {
    const failing: AiProvider = {
      available: true,
      async generateObject() {
        throw new AiCallError(AiCallFailure.Http, 'test-model', {
          inputTokens: 1,
          outputTokens: 0,
          costMicroUsd: 7,
        });
      },
    };

    const { results } = await run(failing);

    expect(results.every(({ failure }) => failure === AiCallFailure.Http)).toBe(true);
    expect(results.every(({ costMicroUsd }) => costMicroUsd === 7)).toBe(true);
  });
});
