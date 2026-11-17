/** Lower case without accents (Latin or Greek) and with the Greek final sigma folded, for matching. */
export function foldSearch(text: string): string {
  return text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/ς/g, 'σ').trim();
}
