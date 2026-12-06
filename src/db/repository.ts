import { Capacitor } from '@capacitor/core';
import { CapacitorSqliteAdapter } from './capacitor-sqlite-adapter';
import { IndexedDBAdapter } from './indexeddb-adapter';
import type { TimetableStorageAdapter } from './types';

let activeAdapter: TimetableStorageAdapter | null = null;
let initPromise: Promise<TimetableStorageAdapter> | null = null;

/**
 * Creates the platform-appropriate storage adapter:
 * - Native Android/iOS via Capacitor -> CapacitorSqliteAdapter (@capacitor-community/sqlite)
 * - Browser / PWA -> IndexedDBAdapter
 * Both expose the exact same TimetableStorageAdapter interface.
 */
export function createStorageAdapter(): TimetableStorageAdapter {
  if (Capacitor.isNativePlatform()) {
    return new CapacitorSqliteAdapter();
  }
  return new IndexedDBAdapter();
}

export async function getTimetableRepository(): Promise<TimetableStorageAdapter> {
  if (activeAdapter) return activeAdapter;
  if (!initPromise) {
    initPromise = (async () => {
      const adapter = createStorageAdapter();
      await adapter.initialize();
      activeAdapter = adapter;
      return adapter;
    })();
  }
  return initPromise;
}

export function resetRepositoryForTest(): void {
  activeAdapter = null;
  initPromise = null;
}
