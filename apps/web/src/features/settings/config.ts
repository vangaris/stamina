import { EMERGENCY_NUMBER } from '@stamina/domain';
import { RoutePath } from '../../enums/route-path.ts';
import { SettingsEntry } from './enums/settings-entry.ts';
import { SettingsGroup } from './enums/settings-group.ts';
import type { SettingsGroupConfig } from './types.ts';

/** The numbers Settings → Safety shows: the EU-wide emergency number and, for Greece, the ambulance (EKAB). */
export const EMERGENCY_NUMBERS = {
  eu: EMERGENCY_NUMBER,
  greeceAmbulance: '166',
} as const;

/** The Settings list: three short groups, so each task is one tap and none needs scrolling at phone size. */
export const SETTINGS_GROUPS: readonly SettingsGroupConfig[] = [
  {
    group: SettingsGroup.Daily,
    entries: [
      { entry: SettingsEntry.Reminders, to: RoutePath.SettingsReminders },
      { entry: SettingsEntry.Install, to: RoutePath.InstallGuide },
    ],
  },
  {
    group: SettingsGroup.Preferences,
    entries: [
      { entry: SettingsEntry.Food, to: RoutePath.SettingsFood },
      { entry: SettingsEntry.Exercises, to: RoutePath.SettingsExercises },
    ],
  },
  {
    group: SettingsGroup.Privacy,
    entries: [
      { entry: SettingsEntry.Safety, to: RoutePath.SettingsSafety },
      { entry: SettingsEntry.Data, to: RoutePath.SettingsData },
    ],
  },
  {
    group: SettingsGroup.Beta,
    entries: [{ entry: SettingsEntry.Invites, to: RoutePath.SettingsInvites }],
  },
];
