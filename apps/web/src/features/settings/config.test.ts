import { describe, expect, it } from 'vitest';
import { HOW_SECTIONS, SETTINGS_GROUPS } from './config.ts';
import { HowSection } from './enums/how-section.ts';
import { SettingsEntry } from './enums/settings-entry.ts';

describe('SETTINGS_GROUPS', () => {
  it('lists every entry exactly once', () => {
    const listed = SETTINGS_GROUPS.flatMap(({ entries }) => entries.map(({ entry }) => entry));
    expect([...listed].sort()).toEqual(Object.values(SettingsEntry).sort());
  });

  it('keeps each group short and never empty', () => {
    for (const { entries } of SETTINGS_GROUPS) {
      expect(entries.length).toBeGreaterThan(0);
      expect(entries.length).toBeLessThanOrEqual(3);
    }
  });

  it('reads every section of How your Program is built once, in order', () => {
    expect(HOW_SECTIONS).toEqual(Object.values(HowSection));
    expect(new Set(HOW_SECTIONS).size).toBe(HOW_SECTIONS.length);
  });
});
