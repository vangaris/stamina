import type { DeviceHost } from '../../reminders/index.ts';

export const IPHONE_USER_AGENT =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1';
export const DESKTOP_USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36';

export interface MakeHostOptions {
  userAgent: string;
  /** Safari's `navigator.standalone`. */
  navigatorStandalone?: boolean;
  /** The `display-mode: standalone` media query. */
  displayModeStandalone?: boolean;
}

/** A browser for the install guide decision. */
export function makeHost({
  userAgent,
  navigatorStandalone,
  displayModeStandalone = false,
}: MakeHostOptions): DeviceHost {
  return {
    navigator: {
      userAgent,
      maxTouchPoints: 0,
      ...(navigatorStandalone === undefined ? {} : { standalone: navigatorStandalone }),
    },
    matchMedia: () => ({ matches: displayModeStandalone }),
  };
}
