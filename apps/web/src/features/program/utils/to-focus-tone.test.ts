import { SessionFocus } from '@stamina/domain';
import { TagTone } from '@stamina/ui-tag';
import { describe, expect, it } from 'vitest';
import { toFocusTone } from './to-focus-tone.ts';

describe('toFocusTone', () => {
  it('gives each Session focus its own tone', () => {
    expect(toFocusTone(SessionFocus.Lower)).toBe(TagTone.Lower);
    expect(toFocusTone(SessionFocus.Upper)).toBe(TagTone.Upper);
    expect(toFocusTone(SessionFocus.Recovery)).toBe(TagTone.Recovery);
  });

  it('never gives two focuses the same tone', () => {
    const tones = Object.values(SessionFocus).map(toFocusTone);

    expect(new Set(tones).size).toBe(tones.length);
  });
});
