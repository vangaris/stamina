import { vi } from 'vitest';
import { useReminderPrompt } from '../composables/useReminderPrompt.ts';
import { createMockMediator } from './create-mock-mediator.ts';
import { createMemoryStorage } from './create-memory-storage.ts';
import { DEVICE_TIME_ZONE } from './setup-reminder-settings.ts';
import { makeDeviceHost, type MakeDeviceHostOptions } from './make-device-host.ts';
import { createReminderPromptStore } from '../utils/create-reminder-prompt-store.ts';

/** `useReminderPrompt` over a mock mediator, a memory storage and a browser that supports push unless told otherwise. */
export function setupReminderPrompt(hostOptions: MakeDeviceHostOptions = {}) {
  const mock = createMockMediator();
  const { host, calls } = makeDeviceHost(hostOptions);
  const storage = createMemoryStorage();
  const onNavigate = vi.fn();
  const flow = useReminderPrompt({
    onNavigate,
    mediator: mock.mediator,
    host,
    timeZone: () => DEVICE_TIME_ZONE,
    store: createReminderPromptStore(storage),
  });
  return { flow, ...mock, host, calls, storage, onNavigate };
}
