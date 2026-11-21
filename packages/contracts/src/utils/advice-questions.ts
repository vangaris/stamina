import { AdviceQuestion } from '../enums/advice-question.ts';
import { AdviceTopicKind } from '../enums/advice-topic-kind.ts';

/** The questions each topic kind offers, in the order the modal lists them. */
export const ADVICE_QUESTIONS: Readonly<Record<AdviceTopicKind, readonly AdviceQuestion[]>> = {
  [AdviceTopicKind.Plan]: [AdviceQuestion.WhyPlan],
  [AdviceTopicKind.Meal]: [AdviceQuestion.WhyMeal, AdviceQuestion.SwapMeal],
  [AdviceTopicKind.Food]: [AdviceQuestion.SwapFood],
  [AdviceTopicKind.Session]: [AdviceQuestion.WhySession, AdviceQuestion.SessionEffort],
  [AdviceTopicKind.Exercise]: [AdviceQuestion.HowToDo, AdviceQuestion.EasierOrHarder],
  [AdviceTopicKind.Day]: [AdviceQuestion.WhyDay],
  [AdviceTopicKind.Week]: [AdviceQuestion.WhyWeek],
  [AdviceTopicKind.Event]: [AdviceQuestion.AboutEvent],
};
