import { describe, expect, it } from 'vitest';
import { TabId } from './enums/tab-id.ts';
import { TAB_ICONS } from './tab-icons.ts';

describe('TAB_ICONS', () => {
  it('has a distinct icon for every tab', () => {
    const icons = Object.values(TabId).map((id) => TAB_ICONS[id]);

    expect(icons.every(Boolean)).toBe(true);
    expect(new Set(icons).size).toBe(Object.values(TabId).length);
  });
});
