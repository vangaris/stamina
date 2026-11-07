import {
  NEVER_ADVISE_DOSE_ID,
  NEVER_ADVISE_PREFIX_MARK,
  SUPPLEMENT_DOSE_PATTERN,
} from '../config.ts';
import { NEVER_ADVISE_TERMS } from '../data/never-advise-terms.ts';
import { canonicalText } from './canonical-text.ts';

const BEFORE = '(?<![\\p{L}\\p{N}])';
const AFTER = '(?![\\p{L}\\p{N}])';
const BETWEEN_WORDS = '\\s+';

function escapeRegex(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** One form as a regex over canonical text: whole words, in order, the starred word with any ending. */
function formPattern(form: string): string {
  const words = canonicalText(form)
    .split(' ')
    .filter((word) => word !== '');
  const body = words
    .map((word) =>
      word.endsWith(NEVER_ADVISE_PREFIX_MARK)
        ? `${escapeRegex(word.slice(0, -1))}\\p{L}*`
        : escapeRegex(word),
    )
    .join(BETWEEN_WORDS);
  return `${BEFORE}${body}${AFTER}`;
}

const MATCHERS = NEVER_ADVISE_TERMS.map((term) => ({
  id: term.id,
  pattern: new RegExp([...term.en, ...term.el].map(formPattern).join('|'), 'u'),
}));

/**
 * The id of the first never-advise term in a text (supplements, doses, named conditions, claims
 * about food), in English or Greek, or `undefined` for ordinary dish text. Case, accents,
 * invisible characters, look-alike letters and separators are folded first, so a spelling trick
 * does not hide a term. Returns the term's code, never the matched text.
 */
export function findNeverAdviseTerm(text: string): string | undefined {
  const canonical = canonicalText(text);
  if (SUPPLEMENT_DOSE_PATTERN.test(canonical)) return NEVER_ADVISE_DOSE_ID;
  return MATCHERS.find((matcher) => matcher.pattern.test(canonical))?.id;
}
