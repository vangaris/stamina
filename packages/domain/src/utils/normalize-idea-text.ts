/**
 * A typed idea as comparable words: lower case, accents removed, the Greek final sigma written
 * as sigma, and anything that is not a letter or a digit turned into a single space.
 */
export function normalizeIdeaText(text: string): string[] {
  return text
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/ς/g, 'σ')
    .split(/[^\p{L}\p{N}]+/u)
    .filter((word) => word.length > 0);
}
