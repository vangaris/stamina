import { describe, expect, it } from 'vitest';
import { NotificationPermissionState } from '../enums/notification-permission-state.ts';
import { makeDeviceHost } from '../testing/make-device-host.ts';
import { requestNotificationPermission } from './request-notification-permission.ts';

describe('requestNotificationPermission', () => {
  it.each(Object.values(NotificationPermissionState))(
    'passes on the answer of the question: %s',
    async (answer) => {
      const { host, calls } = makeDeviceHost({ answer });

      expect(await requestNotificationPermission(host)).toBe(answer);
      expect(calls.permissionAsked).toBe(1);
    },
  );

  it('answers default, granting nothing, where there are no notifications', async () => {
    const { host } = makeDeviceHost({ notifications: false });

    expect(await requestNotificationPermission(host)).toBe(NotificationPermissionState.Default);
  });

  it('answers default when the question itself fails', async () => {
    const { host } = makeDeviceHost();
    host.Notification = {
      permission: NotificationPermissionState.Default,
      requestPermission: async () => {
        throw new Error('not from a tap');
      },
    };

    expect(await requestNotificationPermission(host)).toBe(NotificationPermissionState.Default);
  });
});
