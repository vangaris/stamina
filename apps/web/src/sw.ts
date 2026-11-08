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
import { AUTH_PATH } from './config.ts';
import {
  NOTIFICATION_BADGE,
  NOTIFICATION_ICON,
  NOTIFICATION_TAG,
  parsePushPayload,
  resolveNotificationUrl,
  WINDOW_CLIENTS_QUERY,
} from './features/push-notification/index.ts';

declare const self: ServiceWorkerGlobalScope & {
  /** The precache list vite-plugin-pwa injects at build time. */
  __WB_MANIFEST: (string | { url: string; revision: string | null })[];
};

/** The app shell every deep link (`/meals`) falls back to. */
const APP_SHELL = '/index.html';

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

async function focusOrOpen(target: string): Promise<void> {
  const windows = await self.clients.matchAll(WINDOW_CLIENTS_QUERY);
  const open = windows.find(({ url }) => new URL(url).origin === self.location.origin);
  if (!open) {
    await self.clients.openWindow(target);
    return;
  }
  await open.focus();
  // Move the window to the reminder's page; an uncontrolled window refuses, and stays where it is.
  await open.navigate(target).catch(() => undefined);
}

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const target = resolveNotificationUrl(event.notification.data, self.location.origin);
  event.waitUntil(focusOrOpen(target));
});
