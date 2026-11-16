import { SettingsEntry } from '../enums/settings-entry.ts';
import type { SettingsGroupConfig } from '../types.ts';

/**
 * The groups to draw. The Home Screen guide is listed only where it applies (iOS, not yet
 * installed): elsewhere it would send the person straight back to Today. A group left empty goes.
 */
export function toVisibleGroups(
  groups: readonly SettingsGroupConfig[],
  options: { showInstall: boolean },
): SettingsGroupConfig[] {
  return groups
    .map(({ group, entries }) => ({
      group,
      entries: entries.filter(
        ({ entry }) => entry !== SettingsEntry.Install || options.showInstall,
      ),
    }))
    .filter(({ entries }) => entries.length > 0);
}
