import { EventKind } from '@stamina/domain';
import { describe, expect, it } from 'vitest';
import { canPrepareFor } from './can-prepare-for.ts';

describe('canPrepareFor', () => {
  it('offers preparation for a tournament once it is reviewed', () => {
    expect(canPrepareFor(EventKind.Tournament, true)).toBe(true);
  });

  it('offers none for any Event until then', () => {
    for (const kind of Object.values(EventKind)) {
      expect(canPrepareFor(kind, false)).toBe(false);
    }
  });

  it('is for tournaments only', () => {
    for (const kind of Object.values(EventKind).filter((k) => k !== EventKind.Tournament)) {
      expect(canPrepareFor(kind, true)).toBe(false);
    }
  });
});
