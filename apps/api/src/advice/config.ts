import { AdviceQuestion } from '@stamina/contracts';

/**
 * Names the prompt and schema Advice answers are made with. Change it with every change to
 * `build-advice-prompt.ts` or `advice-answer-schema.ts`: the evaluation set runs in CI when they
 * change. Safety-critical: the prompt and the validators need Vang's sign-off note in the PR.
 */
export const ADVICE_PROMPT_VERSION = 'advice-v2';

/**
 * One call, no retry: the person's daily AI calls are shared with meal ideas and Session picks,
 * and a refused answer is cheap to ask again with "Ask another".
 */
export const ADVICE_MAX_ATTEMPTS = 1;

/** Where the data starts in a prompt, after the fixed instructions (the same marker as the other prompts). */
export const ADVICE_PROMPT_DATA_MARKER = '\n\nData:\n';

/** What the model is asked, in fixed words, for each ready-made question. */
export const ADVICE_QUESTION_INTENT: Readonly<Record<AdviceQuestion, string>> = {
  [AdviceQuestion.WhyPlan]:
    'Explain in plain words why a plan that combines meals and strength training around a sport is built this way.',
  [AdviceQuestion.WhyMeal]:
    'Explain in plain words why a meal made of these foods suits someone who trains.',
  [AdviceQuestion.SwapMeal]:
    'Suggest, in words, one or two other everyday foods or small changes that could replace part of this meal.',
  [AdviceQuestion.SwapFood]:
    'Suggest, in words, one or two other everyday foods that could replace this food.',
  [AdviceQuestion.WhySession]:
    'Explain in plain words what this training Session is for, from its focus and its exercises.',
  [AdviceQuestion.SessionEffort]:
    'Say in plain words how a Session like this should feel (steady effort, leaving some in reserve), and that it is fine to stop early.',
  [AdviceQuestion.HowToDo]: 'Give two or three short cues for doing this exercise with good form.',
  [AdviceQuestion.WhyDay]:
    'Explain in plain words what this day of a training plan is for, from its focus and its exercises if it has a Session, or why a rest day belongs in a plan if it does not.',
  [AdviceQuestion.WhyWeek]:
    'Explain in plain words how the Sessions of this week fit together, from their focuses, and why rest between them matters.',
  [AdviceQuestion.AboutEvent]:
    'Say in plain words how someone can treat a day like this event: eat and drink normally, keep the day before easy, and let the body recover after it.',
  [AdviceQuestion.EasierOrHarder]:
    'Say in plain words when someone might pick the easier or the harder version, using only the named variants if any are given.',
};
