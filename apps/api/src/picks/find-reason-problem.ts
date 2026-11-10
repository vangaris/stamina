import { findNeverAdviseTerm } from '@stamina/domain';
import { Locale } from '@stamina/i18n';
import { ReasonProblem } from './enums/reason-problem.ts';

const GREEK_LETTER = /\p{Script=Greek}/u;

/**
 * The first problem in the reasons of a Session's picks, or `null` when all pass. Every reason
 * must be free of never-advise terms (supplements, doses; English and Greek lists), and for a
 * Greek-language person it must contain at least one Greek letter, so an English answer is
 * refused and the caller falls back. Length is the schema's job.
 */
export function findReasonProblem(
  picks: readonly { reason: string }[],
  locale: Locale,
): ReasonProblem | null {
  for (const { reason } of picks) {
    if (findNeverAdviseTerm(reason) !== undefined) return ReasonProblem.NeverAdvise;
    if (locale === Locale.El && !GREEK_LETTER.test(reason)) return ReasonProblem.NotInLocale;
  }
  return null;
}
