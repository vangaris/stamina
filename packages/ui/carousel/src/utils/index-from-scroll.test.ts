import { describe, expect, it } from 'vitest';
import { indexFromScroll } from './index-from-scroll.ts';

describe('indexFromScroll', () => {
  it('picks the slide the scroll position is nearest to', () => {
    expect(indexFromScroll(0, 300, 4)).toBe(0);
    expect(indexFromScroll(140, 300, 4)).toBe(0);
    expect(indexFromScroll(160, 300, 4)).toBe(1);
    expect(indexFromScroll(900, 300, 4)).toBe(3);
  });

  it('stays inside the slides and survives a zero step', () => {
    expect(indexFromScroll(5000, 300, 4)).toBe(3);
    expect(indexFromScroll(-20, 300, 4)).toBe(0);
    expect(indexFromScroll(100, 0, 4)).toBe(0);
  });
});
