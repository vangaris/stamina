import { SessionStatus } from '@stamina/app-core';
import { watch, type WatchHandle } from 'vue';
import type { StartPersistentStorageRequestOptions } from '../types.ts';
import { requestPersistentStorage } from './request-persistent-storage.ts';

/**
 * Asks the browser to keep this phone's data (the offline queue, the plan cache) from being
 * evicted, the first time `status` says the person is signed in (now, when it already does).
 * Once is enough: a refusal is the browser's answer, not worth asking again. Returns what stops
 * the watching.
 */
export function startPersistentStorageRequest({
  status,
  host,
}: StartPersistentStorageRequestOptions): WatchHandle {
  let requested = false;
  return watch(
    status,
    (now) => {
      if (now !== SessionStatus.SignedIn || requested) return;
      requested = true;
      void requestPersistentStorage(host);
    },
    { immediate: true },
  );
}
