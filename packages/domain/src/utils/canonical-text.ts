import {
  GREEK_LETTERS,
  GREEK_TO_LATIN_LOOKALIKES,
  INVISIBLE_CHARACTERS,
  LATIN_LETTER,
  LATIN_LOOKALIKES,
  LATIN_TO_GREEK_LOOKALIKES,
  TEXT_SEPARATORS,
} from '../config.ts';
import { foldText } from './fold-text.ts';

function mapLetters(word: string, table: Readonly<Record<string, string>>): string {
  return Array.from(word, (letter) => table[letter] ?? letter).join('');
}

/**
 * One word written with look-alike letters of another script ("suрplement" with a Cyrillic "р")
 * reads as one script: Cyrillic letters always as Latin, Greek and Latin as whichever the word has
 * more of (Latin on a tie, so a "μg" is "mg").
 */
function foldWord(word: string): string {
  const latinFolded = mapLetters(word, LATIN_LOOKALIKES);
  const letters = Array.from(latinFolded);
  const latin = letters.filter((letter) => LATIN_LETTER.test(letter)).length;
  const greek = letters.filter((letter) => GREEK_LETTERS.test(letter)).length;
  if (latin === 0 || greek === 0) return latinFolded;
  return mapLetters(
    latinFolded,
    latin >= greek ? GREEK_TO_LATIN_LOOKALIKES : LATIN_TO_GREEK_LOOKALIKES,
  );
}

/**
 * Text as the safety filters compare it, so that a trick of spelling does not hide a word:
 * compatibility forms are unified (full-width letters, ligatures), zero-width, soft-hyphen and
 * other format characters are dropped, case, accents and the Greek final sigma are folded,
 * look-alike letters of Cyrillic and Greek read as Latin or Greek, and dashes, slashes,
 * underscores, dots, middle dots and runs of whitespace become one space.
 */
export function canonicalText(text: string): string {
  const visible = text.normalize('NFKC').replace(INVISIBLE_CHARACTERS, '');
  return foldText(visible)
    .replace(/\p{L}+/gu, foldWord)
    .replace(TEXT_SEPARATORS, ' ')
    .trim();
}
