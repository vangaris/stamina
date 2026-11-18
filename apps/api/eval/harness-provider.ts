import { AiPurpose, type AiProvider } from '../src/ai/index.ts';
import { HARNESS_MODEL } from './config.ts';
import { harnessAdviceAnswer } from './harness-advice-answer.ts';
import { harnessMealIdeasAnswer } from './harness-meal-ideas-answer.ts';
import { harnessPicksAnswer } from './harness-picks-answer.ts';

/**
 * Stands in for a model when no API key is configured (Phase A, CI without secrets): answers a
 * Session picks prompt with the first candidates of each slot and a meal-ideas prompt with a
 * valid idea built from the prompt's catalogue, and an Advice prompt with one neutral sentence. It exercises the harness, the prompt builders and
 * the validators end to end, and proves nothing about a model.
 */
export const harnessProvider: AiProvider = {
  available: true,
  async generateObject({ purpose, prompt, schema }) {
    let answer: unknown;
    switch (purpose) {
      case AiPurpose.SessionPicks:
        answer = harnessPicksAnswer(prompt);
        break;
      case AiPurpose.MealIdea:
        answer = harnessMealIdeasAnswer(prompt);
        break;
      case AiPurpose.Advice:
        answer = harnessAdviceAnswer(prompt);
        break;
      default:
        throw new Error(`the harness answers no ${purpose} prompt`);
    }
    return {
      object: schema.parse(answer),
      model: HARNESS_MODEL,
      usage: { inputTokens: 0, outputTokens: 0, costMicroUsd: 0 },
    };
  },
};
