import { describe, expect, it } from 'vitest';
import { SETTINGS_GROUPS } from '../config.ts';
import { SettingsEntry } from '../enums/settings-entry.ts';
import { SettingsGroup } from '../enums/settings-group.ts';
import { toVisibleGroups } from './to-visible-groups.ts';

const entriesOf = (showInstall: boolean) =>
  toVisibleGroups(SETTINGS_GROUPS, { showInstall }).flatMap((g) => g.entries.map((e) => e.entry));

describe('toVisibleGroups', () => {
  it('lists the Home Screen guide only when it applies', () => {
    expect(entriesOf(true)).toContain(SettingsEntry.Install);
    expect(entriesOf(false)).not.toContain(SettingsEntry.Install);
  });

  it('drops a group left with no entries', () => {
    const install = SETTINGS_GROUPS.flatMap((g) => g.entries).find(
      ({ entry }) => entry === SettingsEntry.Install,
    )!;
    const groups = [{ group: SettingsGroup.Daily, entries: [install] }];
    expect(toVisibleGroups(groups, { showInstall: false })).toEqual([]);
  });
});
