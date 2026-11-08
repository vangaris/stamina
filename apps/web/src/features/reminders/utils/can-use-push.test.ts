import { describe, expect, it } from 'vitest';
import { NotificationPermissionState } from '../enums/notification-permission-state.ts';
import { PushAvailability } from '../enums/push-availability.ts';
import { IPHONE_USER_AGENT, makeDeviceHost } from '../testing/make-device-host.ts';
import { canUsePush } from './can-use-push.ts';

const availability = (options: Parameters<typeof makeDeviceHost>[0]) =>
  canUsePush(makeDeviceHost(options).host);

describe('canUsePush', () => {
  it('is available in a browser with a service worker, push and notifications', () => {
    expect(availability({})).toBe(PushAvailability.Available);
  });

  it('is available while the permission is still to be asked, and once granted', () => {
    expect(availability({ permission: NotificationPermissionState.Default })).toBe(
      PushAvailability.Available,
    );
    expect(availability({ permission: NotificationPermissionState.Granted })).toBe(
      PushAvailability.Available,
    );
  });

  it('is blocked when notifications were refused', () => {
    expect(availability({ permission: NotificationPermissionState.Denied })).toBe(
      PushAvailability.Blocked,
    );
  });

  it.each([
    ['a service worker', { serviceWorker: false }],
    ['push', { pushManager: false }],
    ['notifications', { notifications: false }],
  ])('is unsupported without %s', (_name, options) => {
    expect(availability(options)).toBe(PushAvailability.Unsupported);
  });

  it('needs the app on the Home Screen first on an iPhone in a tab, even if the browser has push', () => {
    expect(availability({ userAgent: IPHONE_USER_AGENT, navigatorStandalone: false })).toBe(
      PushAvailability.NeedsInstall,
    );
  });

  it('is available on an iPhone once the app runs from the Home Screen', () => {
    expect(availability({ userAgent: IPHONE_USER_AGENT, navigatorStandalone: true })).toBe(
      PushAvailability.Available,
    );
  });

  it('is blocked, not unsupported, on an installed iPhone that refused notifications', () => {
    expect(
      availability({
        userAgent: IPHONE_USER_AGENT,
        navigatorStandalone: true,
        permission: NotificationPermissionState.Denied,
      }),
    ).toBe(PushAvailability.Blocked);
  });
});
