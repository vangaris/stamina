import { expect, type Locator, type Page } from '@playwright/test';
import { flattenMessages, formatMessage, Locale, messages } from '@stamina/i18n';

const greek = flattenMessages(messages[Locale.El]);
const english = flattenMessages(messages[Locale.En]);
const GREEK_LETTERS = /[\u0370-\u03FF\u1F00-\u1FFF]/;
/** Shorter English phrases are too likely to be a word in both languages (or a brand). */
const MIN_ENGLISH_PHRASE_LENGTH = 8;
const greekCorpus = Object.values(greek).join('\n').toLowerCase();

/** The Greek message for a key, read from el.json, with ICU arguments filled in. */
export function el(key: string, values?: Record<string, string | number>): string {
  const message = greek[key];
  if (message === undefined) throw new Error(`no Greek message for ${key}`);
  return formatMessage(Locale.El, message, values);
}

/** Exact accessible name, for `getByRole(..., { name })`. */
export const exact = (key: string, values?: Record<string, string | number>) => ({
  name: el(key, values),
  exact: true,
});

/**
 * English phrases that must not show on a Greek screen: the English text of the given keys, minus
 * any that also occurs inside some Greek message (brand names, "Padel", "kg" and the like).
 */
export function englishPhrases(keys: readonly string[]): string[] {
  return keys
    .map((key) => {
      const phrase = english[key];
      if (phrase === undefined) throw new Error(`no English message for ${key}`);
      return phrase;
    })
    .filter(
      (phrase) =>
        !phrase.includes('{') &&
        phrase.length >= MIN_ENGLISH_PHRASE_LENGTH &&
        !greekCorpus.includes(phrase.toLowerCase()),
    );
}

/**
 * The mechanical "no English leaking" check on one screen: `lang="el"`, a Greek heading, Greek
 * letters in the main region and none of the English key phrases. Collects what is visible
 * (innerText), so hidden text does not count.
 */
export async function expectGreekScreen(
  page: Page,
  { headingKey, englishKeys }: { headingKey: string; englishKeys: readonly string[] },
) {
  await expect(page.locator('html')).toHaveAttribute('lang', 'el');
  const heading = page.getByRole('heading', { name: el(headingKey), exact: true }).first();
  await expect(heading).toBeVisible();
  expect(await heading.innerText()).toMatch(GREEK_LETTERS);
  const main = page.getByRole('main');
  await expect(main).toContainText(GREEK_LETTERS);
  await expectNoEnglishIn(main, englishKeys);
}

export async function expectNoEnglishIn(region: Locator, englishKeys: readonly string[]) {
  const text = (await region.innerText()).toLowerCase();
  expect(text).toMatch(GREEK_LETTERS);
  for (const phrase of englishPhrases(englishKeys)) {
    expect(text, `English text leaking on a Greek screen: "${phrase}"`).not.toContain(
      phrase.toLowerCase(),
    );
  }
}
