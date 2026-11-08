import { vi } from 'vitest';
import { useReminderSettings } from '../composables/useReminderSettings.ts';
import { createMockMediator } from './create-mock-mediator.ts';
import { makeDeviceHost, type MakeDeviceHostOptions } from './make-device-host.ts';

export const DEVICE_TIME_ZONE = 'Europe/Athens';

/** `useReminderSettings` over a mock mediator and a browser that supports push unless told otherwise. */
export function setupReminderSettings(hostOptions: MakeDeviceHostOptions = {}) {
  const mock = createMockMediator();
  const { host, calls } = makeDeviceHost(hostOptions);
  const onNavigate = vi.fn();
  const flow = useReminderSettings({
    onNavigate,
    mediator: mock.mediator,
    host,
    timeZone: () => DEVICE_TIME_ZONE,
  });
  return { flow, ...mock, host, calls, onNavigate };
}
