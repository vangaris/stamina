import { describe, expect, it } from 'vitest';
import { CookingEffort } from '../enums/cooking-effort.ts';
import { EatingPattern } from '../enums/eating-pattern.ts';
import { MealSlot } from '../enums/meal-slot.ts';
import type { MealTemplate } from '../types.ts';
import { anotherTemplate } from './another-template.ts';

function template(id: string, effort: CookingEffort): MealTemplate {
  return {
    id,
    pattern: EatingPattern.Everything,
    slot: MealSlot.Lunch,
    effort,
    names: { en: id, el: id },
    ingredients: [],
  };
}

const QUICK = CookingEffort.Quick;
const COOK = CookingEffort.Normal;
const candidates = [
  template('a', COOK),
  template('b', QUICK),
  template('c', QUICK),
  template('d', QUICK),
  template('e', COOK),
];
const base = { candidates, effort: QUICK, dayNumber: 0, slotIndex: 0, slotsOfKind: 1 };

function chain(taps: number, otherSlots: string[] = []): string[] {
  const seen: string[] = [];
  let current: string | null = null;
  for (let tap = 0; tap < taps; tap += 1) {
    const next = anotherTemplate({
      ...base,
      current,
      taken: new Set([...otherSlots, ...(current ? [current] : [])]),
    });
    seen.push(next!.id);
    current = next!.id;
  }
  return seen;
}

describe('anotherTemplate', () => {
  it('walks the whole cycle, effort first, before a dish comes back', () => {
    const seen = chain(5);
    expect(new Set(seen).size).toBe(5);
    expect(seen.slice(0, 3).sort()).toEqual(['b', 'c', 'd']);
  });

  it('is deterministic and cyclic', () => {
    expect(chain(7).slice(5)).toEqual(chain(7).slice(0, 2));
  });

  it('never returns the current dish and skips one another slot shows', () => {
    const seen = chain(8, ['c']);
    expect(seen).not.toContain('c');
    for (let index = 1; index < seen.length; index += 1) {
      expect(seen[index]).not.toBe(seen[index - 1]);
    }
  });

  it('gives the current dish back when it is the only candidate', () => {
    const only = [template('a', QUICK)];
    expect(
      anotherTemplate({ ...base, candidates: only, current: 'a', taken: new Set(['a']) })?.id,
    ).toBe('a');
    expect(anotherTemplate({ ...base, candidates: [], current: null, taken: new Set() })).toBe(
      undefined,
    );
  });
});
