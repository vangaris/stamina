import { describe, expect, it } from 'vitest';
import { foldSearch } from './fold-search.ts';

describe('foldSearch', () => {
  it('ignores case, Latin accents, Greek accents and the final sigma', () => {
    expect(foldSearch('  Crème Brûlée ')).toBe('creme brulee');
    expect(foldSearch('Καθίσματα')).toBe(foldSearch('ΚΑΘΙΣΜΑΤΑ'));
    expect(foldSearch('Ώμος')).toBe(foldSearch('ωμοσ'));
  });
});
