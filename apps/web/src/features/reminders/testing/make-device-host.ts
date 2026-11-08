import { STANDALONE_DISPLAY_QUERY } from '../config.ts';
import { NotificationPermissionState } from '../enums/notification-permission-state.ts';
import type { PushHost, PushSubscribeOptions } from '../types.ts';

export const IPHONE_USER_AGENT =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1';
/** A Mac, and also an iPad that asks for desktop sites: only the touch points tell them apart. */
export const MACINTOSH_USER_AGENT =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Safari/605.1.15';
export const ANDROID_USER_AGENT =
  'Mozilla/5.0 (Linux; Android 15; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36';

/** The subscription JSON the fake push manager makes. */
export const FAKE_SUBSCRIPTION_JSON = {
  endpoint: 'https://push.example/send/abc',
  keys: {
    p256dh: 'BNcRdreALRFXTkOOUHK1EtK2wtaz5Ry4YfYCA_0QTpQ',
    auth: 'tBHItJI5svbpez7KI4CCXg',
  },
};

export interface MakeDeviceHostOptions {
  userAgent?: string;
  maxTouchPoints?: number;
  /** Safari's `navigator.standalone`; left out for a browser that has none. */
  navigatorStandalone?: boolean;
  /** The `display-mode: standalone` media query. */
  displayModeStandalone?: boolean;
  serviceWorker?: boolean;
  pushManager?: boolean;
  /** False: the browser has no Notification API. */
  notifications?: boolean;
  permission?: NotificationPermissionState;
  /** What the permission prompt answers when asked. */
  answer?: NotificationPermissionState;
  /** The push manager refuses to subscribe. */
  subscribeFails?: boolean;
}

/** A browser for the platform and push checks (an Android phone with everything supported), plus what was asked of it. */
export function makeDeviceHost({
  userAgent = ANDROID_USER_AGENT,
  maxTouchPoints = 5,
  navigatorStandalone,
  displayModeStandalone = false,
  serviceWorker = true,
  pushManager = true,
  notifications = true,
  permission = NotificationPermissionState.Default,
  answer = NotificationPermissionState.Granted,
  subscribeFails = false,
}: MakeDeviceHostOptions = {}) {
  const calls = { permissionAsked: 0, subscribed: [] as PushSubscribeOptions[] };
  const host: PushHost = {
    navigator: {
      userAgent,
      maxTouchPoints,
      ...(navigatorStandalone === undefined ? {} : { standalone: navigatorStandalone }),
      ...(serviceWorker
        ? {
            serviceWorker: {
              ready: Promise.resolve({
                pushManager: {
                  subscribe: async (options: PushSubscribeOptions) => {
                    calls.subscribed.push(options);
                    if (subscribeFails) throw new DOMException('refused', 'NotAllowedError');
                    return { toJSON: () => FAKE_SUBSCRIPTION_JSON };
                  },
                },
              }),
            },
          }
        : {}),
    },
    matchMedia: (query) => ({
      matches: query === STANDALONE_DISPLAY_QUERY && displayModeStandalone,
    }),
    ...(pushManager ? { PushManager: class {} } : {}),
    ...(notifications
      ? {
          Notification: {
            permission,
            requestPermission: async () => {
              calls.permissionAsked += 1;
              return answer;
            },
          },
        }
      : {}),
  };
  return { host, calls };
}
