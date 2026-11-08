import { SessionStatus } from '@stamina/app-core';
import { describe, expect, it } from 'vitest';
import { nextTick, ref } from 'vue';
import type { PersistentStorageHost } from '../types.ts';
import { startPersistentStorageRequest } from './start-persistent-storage-request.ts';

function setup(initial: SessionStatus) {
  const calls = { persist: 0 };
  const host: PersistentStorageHost = {
    navigator: {
      storage: {
        persisted: async () => false,
        persist: async () => {
          calls.persist += 1;
          return true;
        },
      },
    },
  };
  const status = ref(initial);
  const stop = startPersistentStorageRequest({ status, host });
  return { status, calls, stop };
}

const settle = async () => {
  await nextTick();
  await Promise.resolve();
  await Promise.resolve();
};

describe('startPersistentStorageRequest', () => {
  it('asks at once when the person is already signed in', async () => {
    const { calls } = setup(SessionStatus.SignedIn);
    await settle();

    expect(calls.persist).toBe(1);
  });

  it('waits for the sign-in, and asks only once however often the status changes', async () => {
    const { status, calls } = setup(SessionStatus.Unknown);
    await settle();
    expect(calls.persist).toBe(0);

    status.value = SessionStatus.SignedIn;
    await settle();
    status.value = SessionStatus.SignedOut;
    await settle();
    status.value = SessionStatus.SignedIn;
    await settle();

    expect(calls.persist).toBe(1);
  });

  it('never asks while signed out', async () => {
    const { calls } = setup(SessionStatus.SignedOut);
    await settle();

    expect(calls.persist).toBe(0);
  });

  it('stops asking once stopped', async () => {
    const { status, calls, stop } = setup(SessionStatus.Unknown);
    stop();

    status.value = SessionStatus.SignedIn;
    await settle();

    expect(calls.persist).toBe(0);
  });
});
