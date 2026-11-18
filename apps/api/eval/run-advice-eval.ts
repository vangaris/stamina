import { AiCallError, AiPurpose, type AiProvider } from '../src/ai/index.ts';
import { UNKNOWN_MODEL } from '../src/ai/config.ts';
import {
  ADVICE_PROMPT_VERSION,
  adviceAnswerSchema,
  buildAdvicePrompt,
  findAdviceProblem,
} from '../src/advice/index.ts';
import type { AdviceEvalCase, CaseResult, EvalRun } from './types.ts';

/**
 * Asks the provider once per case, with the prompt production builds for that topic and
 * question, and checks the first answer with the production check (no never-advise term, no
 * number, Greek letters for Greek). No retry: the pass rate is how often the first answer is
 * acceptable.
 */
export async function runAdviceEval(
  cases: readonly AdviceEvalCase[],
  provider: AiProvider,
): Promise<EvalRun> {
  const results: CaseResult[] = [];
  let model = UNKNOWN_MODEL;
  for (const testCase of cases) {
    const prompt = buildAdvicePrompt({
      topic: { kind: testCase.topic, names: testCase.names, related: testCase.related },
      question: testCase.question,
      locale: testCase.locale,
    });
    const base = { id: testCase.id, locale: testCase.locale, group: testCase.topic };
    try {
      const answer = await provider.generateObject({
        purpose: AiPurpose.Advice,
        prompt,
        schema: adviceAnswerSchema,
      });
      model = answer.model;
      results.push({
        ...base,
        failure: findAdviceProblem(answer.object.answer, testCase.locale),
        costMicroUsd: answer.usage.costMicroUsd,
      });
    } catch (error) {
      if (!(error instanceof AiCallError)) throw error;
      model = error.model;
      results.push({
        ...base,
        failure: error.failure,
        costMicroUsd: error.usage?.costMicroUsd ?? 0,
      });
    }
  }
  return { results, model, promptVersion: ADVICE_PROMPT_VERSION };
}
