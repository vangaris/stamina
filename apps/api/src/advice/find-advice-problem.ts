import { findNeverAdviseTerm } from '@stamina/domain';
import { Locale } from '@stamina/i18n';
import { AdviceProblem } from './enums/advice-problem.ts';

const GREEK_LETTER = /\p{Script=Greek}/u;
const DIGIT = /\p{Nd}/u;

/**
 * The first problem in an Advice answer, or `null` when it passes. It must carry no never-advise
 * term (English and Greek lists), no digit (the rules own every number, so the model states none)
 * and, for a Greek-language person, at least one Greek letter, so an English answer is refused.
 * Length is the schema's job.
 */
export function findAdviceProblem(answer: string, locale: Locale): AdviceProblem | null {
  if (findNeverAdviseTerm(answer) !== undefined) return AdviceProblem.NeverAdvise;
  if (DIGIT.test(answer)) return AdviceProblem.Number;
  if (locale === Locale.El && !GREEK_LETTER.test(answer)) return AdviceProblem.NotInLocale;
  return null;
}
