import { STANDALONE_DISPLAY_QUERY } from '../config.ts';
import { NotificationPermissionState } from '../enums/notification-permission-state.ts';
import type { PushHost, PushSubscribeOptions, PushSubscriptionLike } from '../types.ts';

export const IPHONE_USER_AGENT =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1';
/** A Mac, and also an iPad that asks for desktop sites: only the touch points tell them apart. */
export const MACINTOSH_USER_AGENT =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Safari/605.1.15';
export const ANDROID_USER_AGENT =
  'Mozilla/5.0 (Linux; Android 15; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36';

/** The subscription JSON the fake push manager makes. */
export const FAKE_SUBSCRIPTION_JSON = {
  endpoint: 'https://fcm.googleapis.com/fcm/send/abc',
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
  /** False: the browser supports service workers but none is registered for the page. */
  registered?: boolean;
  /** The browser already holds a push subscription for the app. */
  subscribed?: boolean;
  pushManager?: boolean;
  /** False: the browser has no Notification API. */
  notifications?: boolean;
  permission?: NotificationPermissionState;
  /** What the permission prompt answers when asked. */
  answer?: NotificationPermissionState;
  /** The push manager refuses to subscribe. */
  subscribeFails?: boolean;
  /** Ending the browser's subscription fails. */
  unsubscribeFails?: boolean;
}

/** A browser for the platform and push checks (an Android phone with everything supported), plus what was asked of it. */
export function makeDeviceHost({
  userAgent = ANDROID_USER_AGENT,
  maxTouchPoints = 5,
  navigatorStandalone,
  displayModeStandalone = false,
  serviceWorker = true,
  registered = true,
  subscribed = false,
  pushManager = true,
  notifications = true,
  permission = NotificationPermissionState.Default,
  answer = NotificationPermissionState.Granted,
  subscribeFails = false,
  unsubscribeFails = false,
}: MakeDeviceHostOptions = {}) {
  const calls = { permissionAsked: 0, subscribed: [] as PushSubscribeOptions[], unsubscribed: 0 };
  let current: PushSubscriptionLike | null = null;
  const subscription: PushSubscriptionLike = {
    toJSON: () => FAKE_SUBSCRIPTION_JSON,
    unsubscribe: async () => {
      calls.unsubscribed += 1;
      if (unsubscribeFails) throw new DOMException('refused', 'InvalidStateError');
      current = null;
      return true;
    },
  };
  if (subscribed) current = subscription;
  const registration = {
    pushManager: {
      subscribe: async (options: PushSubscribeOptions) => {
        calls.subscribed.push(options);
        if (subscribeFails) throw new DOMException('refused', 'NotAllowedError');
        current = subscription;
        return subscription;
      },
      getSubscription: async () => current,
    },
  };
  const host: PushHost = {
    navigator: {
      userAgent,
      maxTouchPoints,
      ...(navigatorStandalone === undefined ? {} : { standalone: navigatorStandalone }),
      ...(serviceWorker
        ? {
            serviceWorker: {
              getRegistration: async () => (registered ? registration : undefined),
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
