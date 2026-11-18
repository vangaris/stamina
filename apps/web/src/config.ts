import { RouteName } from './enums/route-name.ts';

/** Same-origin path that proxies Neon Auth (Vite proxy locally, a Pages Function in production). */
export const AUTH_PATH = '/auth';

/** The app shell the service worker serves for every deep link (`/meals`) when offline. */
export const APP_SHELL = '/index.html';

/** API origin used by `vite dev` when `VITE_API_URL` is not set. */
export const DEV_API_URL = 'http://127.0.0.1:8787';

/**
 * Screens that have no tab bar: people there are signed out or still setting up, or (the Session
 * screen) are in the middle of a workout and need the whole screen.
 */
export const ROUTES_WITHOUT_TABS: readonly RouteName[] = [
  RouteName.SignIn,
  RouteName.Start,
  RouteName.Onboarding,
  RouteName.Consent,
  RouteName.Screening,
  RouteName.Referred,
  RouteName.Paused,
  RouteName.Reveal,
  RouteName.InstallGuide,
  RouteName.SessionDetail,
];

/**
 * Screens anyone may open: signing in, onboarding, the safety steps themselves and the data screen
 * (a person who withdrew consent must still be able to take their data and go). Every other
 * screen needs onboarding, both consents and a Screening that allows training, so a new route is
 * gated until it is listed here on purpose.
 */
export const UNGATED_ROUTES: readonly RouteName[] = [
  RouteName.SignIn,
  RouteName.Start,
  RouteName.Onboarding,
  RouteName.Consent,
  RouteName.Screening,
  RouteName.Referred,
  RouteName.Paused,
  RouteName.SettingsData,
  // Static words about how the Program is built: no health data, and it explains the Referred and Paused states too.
  RouteName.SettingsHow,
  RouteName.DevUi,
];

/** How often the app retries the offline queue while open, so a request that failed in a way worth retrying while online is sent without waiting for a focus or online event. */
export const SYNC_RETRY_MS = 30_000;
