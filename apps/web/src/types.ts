import type { Mediator, Services, SessionStatus, Stores } from '@stamina/app-core';
import type { WatchSource } from 'vue';
import type { RouteName } from './enums/route-name.ts';

export interface SafetyGuardOptions {
  /** Routes anyone may open: sign-in, onboarding and the safety steps. Every other route is gated. */
  ungatedRoutes: readonly RouteName[];
  /** Resolved on each navigation, so the guard can be created before the app's services exist. */
  mediator: () => Mediator;
  /** The time now, for "today" on the person's calendar. Defaults to the browser's clock. */
  now?: () => Date;
}

export interface ServicesEnvInput {
  /** `VITE_SERVICES_MODE`; only `dev` changes anything. */
  mode?: string | undefined;
  /** `VITE_API_URL`, or the dev default. */
  apiUrl?: string | undefined;
  /** The origin the app is served from (`location.origin`). */
  origin: string;
}

export interface StartAppSyncOptions {
  services: Services;
  stores: Stores;
  /** The browser's `window`; anything that emits `focus` and `online`. */
  target: EventTarget;
}

/** The part of the browser's storage manager the persistent-storage request uses. */
export interface PersistentStorageManager {
  persist(): Promise<boolean>;
  persisted(): Promise<boolean>;
}

/** The browser as the persistent-storage request reads it: `window` fits; old browsers have no `storage`. */
export interface PersistentStorageHost {
  navigator: { storage?: PersistentStorageManager | undefined };
}

export interface StartPersistentStorageRequestOptions {
  /** The session's status; the request is made the first time it is signed in. */
  status: WatchSource<SessionStatus>;
  host: PersistentStorageHost;
}
