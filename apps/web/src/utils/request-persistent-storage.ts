import type { PersistentStorageHost } from '../types.ts';

/**
 * Asks the browser not to evict this app's data (the offline queue and the plan cache) when the
 * phone is short of space. Resolves whether the storage is persistent afterwards; a browser
 * without the Storage API, or one that refuses or fails, resolves false and nothing else changes.
 * An already persistent origin is not asked again.
 */
export async function requestPersistentStorage({
  navigator,
}: PersistentStorageHost): Promise<boolean> {
  const { storage } = navigator;
  if (!storage) return false;
  try {
    return (await storage.persisted()) || (await storage.persist());
  } catch {
    return false;
  }
}
