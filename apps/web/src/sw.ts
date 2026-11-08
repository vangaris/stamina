/// <reference lib="webworker" />
/**
 * The app's service worker (vite-plugin-pwa, `injectManifest`): precaches the build, serves the
 * app shell for deep links offline, and shows the daily Check-in reminder pushed by the server.
 * Logic that can be tested lives in `features/push-notification`; this file only wires events.
 */
import { clientsClaim } from 'workbox-core';
import {
  cleanupOutdatedCaches,
  createHandlerBoundToURL,
  precacheAndRoute,
} from 'workbox-precaching';
import { NavigationRoute, registerRoute } from 'workbox-routing';
import { APP_SHELL, AUTH_PATH } from './config.ts';
import {
  NOTIFICATION_BADGE,
  NOTIFICATION_ICON,
  NOTIFICATION_TAG,
  focusOrOpenWindow,
  parsePushPayload,
  resolveNotificationUrl,
} from './features/push-notification/index.ts';

declare const self: ServiceWorkerGlobalScope & {
  /** The precache list vite-plugin-pwa injects at build time. */
  __WB_MANIFEST: (string | { url: string; revision: string | null })[];
};

// A new worker takes over at once (`registerType: 'autoUpdate'`).
void self.skipWaiting();
clientsClaim();

precacheAndRoute(self.__WB_MANIFEST);
cleanupOutdatedCaches();

// SPA: deep links open the cached shell offline, except a page load of the auth proxy, which must
// reach the network.
registerRoute(
  new NavigationRoute(createHandlerBoundToURL(APP_SHELL), {
    denylist: [new RegExp(`^${AUTH_PATH}/`)],
  }),
);

// The event names are the browser's own (typed by the worker lib), not ours to enumerate.
self.addEventListener('push', (event) => {
  const payload = parsePushPayload(event.data?.text() ?? null, self.navigator.language);
  event.waitUntil(
    self.registration.showNotification(payload.title, {
      body: payload.body,
      icon: NOTIFICATION_ICON,
      badge: NOTIFICATION_BADGE,
      tag: NOTIFICATION_TAG,
      data: { url: payload.url },
    }),
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const target = resolveNotificationUrl(event.notification.data, self.location.origin);
  event.waitUntil(
    focusOrOpenWindow({
      clients: {
        matchAll: async (options) => [...(await self.clients.matchAll(options))],
        openWindow: (url) => self.clients.openWindow(url),
      },
      origin: self.location.origin,
      target,
    }),
  );
});
