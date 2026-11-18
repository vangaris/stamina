import { flattenMessages, Locale, messages } from '@stamina/i18n';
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

  it('reads every section of How your Program is built exactly once', () => {
    expect([...HOW_SECTIONS].sort()).toEqual(Object.values(HowSection).sort());
    expect(new Set(HOW_SECTIONS).size).toBe(HOW_SECTIONS.length);
  });

  it('has a title and a body in English and in Greek for every section', () => {
    for (const locale of [Locale.En, Locale.El]) {
      const flat = flattenMessages(messages[locale]);
      for (const section of HOW_SECTIONS) {
        for (const part of ['title', 'body']) {
          const text = flat[`settings.how.sections.${section}.${part}`];
          expect(text, `${locale} ${section} ${part}`).toBeTruthy();
        }
      }
    }
  });
});
