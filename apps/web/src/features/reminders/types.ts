import type { Mediator } from '@stamina/app-core';
import type { PushSubscriptionJson } from '@stamina/contracts';
import type { RoutePath } from '../../enums/route-path.ts';
import type { DevicePlatform } from './enums/device-platform.ts';
import type { ReminderMessageKey } from './enums/reminder-message-key.ts';

/** What the page reports of the phone: enough to tell iOS and the Home Screen app apart. */
export interface DeviceNavigator {
  userAgent: string;
  maxTouchPoints: number;
  /** Safari's own flag: true in an app opened from the Home Screen. */
  standalone?: boolean | undefined;
}

/** The browser as the platform checks read it: `window` fits. */
export interface DeviceHost {
  navigator: DeviceNavigator;
  matchMedia(query: string): { matches: boolean };
}

export interface DevicePlatformInfo {
  platform: DevicePlatform;
  /** Opened from the Home Screen (or installed), not in a browser tab. */
  standalone: boolean;
}

/** The part of `PushSubscription` the app reads. */
export interface PushSubscriptionLike {
  toJSON(): unknown;
  unsubscribe(): Promise<boolean>;
}

export interface PushSubscribeOptions {
  userVisibleOnly: boolean;
  applicationServerKey: BufferSource;
}

/** The part of the service worker registration the app subscribes through. */
export interface PushRegistrationLike {
  pushManager: {
    subscribe(options: PushSubscribeOptions): Promise<PushSubscriptionLike>;
    getSubscription(): Promise<PushSubscriptionLike | null>;
  };
}

export interface ServiceWorkerContainerLike {
  /** Resolves with nothing when no worker is registered (unlike `ready`, which waits for one). */
  getRegistration(): Promise<PushRegistrationLike | undefined>;
}

/** The part of `Notification` the app uses. */
export interface NotificationLike {
  permission: NotificationPermission;
  requestPermission(): Promise<NotificationPermission>;
}

/** The browser as the push checks and the subscribing read it: `window` fits. */
export interface PushHost extends DeviceHost {
  navigator: DeviceNavigator & { serviceWorker?: ServiceWorkerContainerLike | undefined };
  PushManager?: unknown;
  Notification?: NotificationLike | undefined;
}

export interface PushHostOptions {
  host: PushHost;
}

export interface SubscribeToPushOptions extends PushHostOptions {
  /** The server's public key (base64url) the subscription is made with. */
  vapidPublicKey: string;
}

/** The part of `localStorage` the prompt needs; tests pass a memory one. */
export interface ReminderPromptStorage {
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => void;
  removeItem: (key: string) => void;
}

/** Remembers on this device that the person said "Not now". */
export interface ReminderPromptStore {
  dismissed: () => boolean;
  dismiss: () => void;
}

export interface UseReminderSettingsOptions {
  /** Called when the person must sign in again. */
  onNavigate: (path: RoutePath) => void;
  /** Defaults to the app mediator. */
  mediator?: Mediator;
  /** Defaults to the browser's `window`. */
  host?: PushHost;
  /** The device's time zone. Defaults to the browser's. */
  timeZone?: () => string;
}

export interface UseReminderPromptOptions {
  onNavigate: (path: RoutePath) => void;
  mediator?: Mediator;
  host?: PushHost;
  timeZone?: () => string;
  /** Defaults to one over `localStorage`. */
  store?: ReminderPromptStore;
}

/** The subscription as the server stores it, or null when the browser could not make one. */
export type PushSubscriptionResult = PushSubscriptionJson | null;

export interface ReminderNotificationsProps {
  /** This phone is registered for push. */
  subscribed: boolean;
  /** Push is registered for another device: turning it on here moves it. */
  onOtherDevice: boolean;
  /** "Turn on notifications" is offered. */
  canTurnOn: boolean;
  /** A change is being sent: the buttons wait. */
  busy: boolean;
  /** Why this phone cannot get push, when it cannot. */
  statusKey: ReminderMessageKey | undefined;
}

export interface ReminderNotificationsEmits {
  (event: 'turn-on'): void;
  (event: 'turn-off'): void;
}

export interface ReminderPromptCardProps {
  /** The question is on screen (the buttons wait while `saving`). */
  asking: boolean;
  saving: boolean;
  /** The reminder is set: the card says so instead of asking. */
  done: boolean;
  /** The time "Yes" sets, `HH:MM`. */
  time: string;
  messageKey: ReminderMessageKey | undefined;
  isError: boolean;
}

export interface ReminderPromptCardEmits {
  (event: 'accept'): void;
  (event: 'dismiss'): void;
}
