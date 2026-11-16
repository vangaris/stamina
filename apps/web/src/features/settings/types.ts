import type { Mediator } from '@stamina/app-core';
import type { ApiClient } from '@stamina/contracts';
import type { SettingsEntry } from './enums/settings-entry.ts';
import type { SettingsGroup } from './enums/settings-group.ts';
import type { YourDataMessageKey } from './enums/your-data-message-key.ts';
import type { RoutePath } from '../../enums/route-path.ts';
import type { UseDataRightsOptions } from '../safety/index.ts';

export interface UseYourDataOptions extends Pick<UseDataRightsOptions, 'save' | 'unsubscribePush'> {
  /** Called when the person must go to another screen (the start after deleting, or consent again). */
  onNavigate: (path: RoutePath) => void;
  /** Defaults to the app mediator. */
  mediator?: Mediator;
}

export interface YourDataOverviewProps extends OverviewCopy {
  /** Whether Stamina may process the person's health data; when not, only export and delete are offered. */
  consentActive: boolean;
  /** The person just withdrew their consent on this screen. */
  justWithdrew: boolean;
  /** The files were just downloaded. */
  exported: boolean;
  busy: boolean;
  /** The translated message; empty when there is none. */
  error?: string | undefined;
}

export interface YourDataOverviewEmits {
  export: [];
  withdraw: [];
  delete: [];
  'give-consent': [];
}

export interface WithdrawConfirmProps {
  busy: boolean;
  /** The translated message; empty when there is none. */
  error?: string | undefined;
}

export interface WithdrawConfirmEmits {
  confirm: [];
  cancel: [];
}

export interface DataActionCardProps {
  /** The translated heading. */
  title: string;
  /** The translated explanation of what the button does. */
  body: string;
}

export interface SetupYourDataOptions {
  signedIn?: boolean;
  /** Replaces some API calls. */
  api?: (base: ApiClient) => Partial<ApiClient>;
}

/** The message keys the overview shows, by whether the health-data consent is in force. */
export interface OverviewCopy {
  titleKey: YourDataMessageKey;
  introKey: YourDataMessageKey;
}

export interface SettingsEntryConfig {
  entry: SettingsEntry;
  /** The screen it opens. */
  to: RoutePath;
}

export interface SettingsGroupConfig {
  group: SettingsGroup;
  entries: readonly SettingsEntryConfig[];
}

export interface SettingsGroupListProps {
  group: SettingsGroup;
  entries: readonly SettingsEntryConfig[];
}
