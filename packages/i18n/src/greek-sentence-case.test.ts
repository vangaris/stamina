import { describe, expect, it } from 'vitest';
import { messages } from './config.ts';
import { Locale } from './enums/locale.ts';
import { flattenMessages } from './utils/flatten-messages.ts';

// Style guide (docs/greek-style-guide.md), rule 2: sentence case. A capital only starts a sentence or
// names something: the app's own screens, Apple's «Οθόνη Αφετηρίας», the Safari «Κοινοποίηση» button, the country.
// Domain nouns (προπόνηση, πρόγραμμα, στόχος, φορτίο, γεύματα, ...) stay lowercase mid-sentence.
const PROPER_NAMES: Record<string, true> = {
  Σήμερα: true,
  Ημερολόγιο: true,
  Ρυθμίσεις: true,
  Οθόνη: true,
  Αφετηρίας: true,
  Κοινοποίηση: true,
  Ελλάδα: true,
};

// A capitalised Greek word that follows a lowercase Greek word or a comma inside one sentence.
const CAPITAL_AFTER_LOWERCASE = /(?<=[α-ωά-ώ,]\s)[Α-ΩΆ-Ώ][α-ωά-ώ]+/gu;

describe('the Greek messages', () => {
  it('use sentence case: no capitalised domain noun in the middle of a sentence', () => {
    const offenders = Object.entries(flattenMessages(messages[Locale.El]))
      .map(([key, value]) => ({
        key,
        words: (value.match(CAPITAL_AFTER_LOWERCASE) ?? []).filter(
          (word) => !(word in PROPER_NAMES),
        ),
      }))
      .filter(({ words }) => words.length > 0)
      .map(({ key, words }) => `${key}: ${words.join(', ')}`);
    expect(offenders).toEqual([]);
  });
});
