import { describe, expect, it } from 'vitest';
import type { PersistentStorageHost } from '../types.ts';
import { requestPersistentStorage } from './request-persistent-storage.ts';

function setup({ persisted = false, grant = true, fail = false } = {}) {
  const calls = { persist: 0, persisted: 0 };
  const host: PersistentStorageHost = {
    navigator: {
      storage: {
        persisted: async () => {
          calls.persisted += 1;
          return persisted;
        },
        persist: async () => {
          calls.persist += 1;
          if (fail) throw new Error('refused');
          return grant;
        },
      },
    },
  };
  return { host, calls };
}

describe('requestPersistentStorage', () => {
  it('asks the browser to make the storage persistent', async () => {
    const { host, calls } = setup();

    expect(await requestPersistentStorage(host)).toBe(true);
    expect(calls.persist).toBe(1);
  });

  it('does not ask again when the storage is already persistent', async () => {
    const { host, calls } = setup({ persisted: true });

    expect(await requestPersistentStorage(host)).toBe(true);
    expect(calls.persist).toBe(0);
  });

  it('resolves false when the browser says no', async () => {
    const { host } = setup({ grant: false });

    expect(await requestPersistentStorage(host)).toBe(false);
  });

  it('resolves false, and does not throw, when the browser fails', async () => {
    const { host } = setup({ fail: true });

    expect(await requestPersistentStorage(host)).toBe(false);
  });

  it('does nothing in a browser without the Storage API', async () => {
    expect(await requestPersistentStorage({ navigator: {} })).toBe(false);
  });
});
