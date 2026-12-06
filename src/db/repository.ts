import { Capacitor } from '@capacitor/core';
import type { TimetableStorageAdapter } from './types';

let activeAdapter: TimetableStorageAdapter | null = null;
let initPromise: Promise<TimetableStorageAdapter> | null = null;

/**
 * Lazily loads and initializes the platform-appropriate storage adapter:
 * - Native Android/iOS via Capacitor -> CapacitorSqliteAdapter (@capacitor-community/sqlite)
 * - Browser / PWA -> IndexedDBAdapter
 * Dynamic imports keep native SQLite code out of the browser bundle.
 */
export async function createStorageAdapter(): Promise<TimetableStorageAdapter> {
  if (Capacitor.isNativePlatform()) {
    const { CapacitorSqliteAdapter } = await import('./capacitor-sqlite-adapter');
    return new CapacitorSqliteAdapter();
  }
  const { IndexedDBAdapter } = await import('./indexeddb-adapter');
  return new IndexedDBAdapter();
}

export async function getTimetableRepository(): Promise<TimetableStorageAdapter> {
  if (activeAdapter) return activeAdapter;
  if (!initPromise) {
    initPromise = (async () => {
      const adapter = await createStorageAdapter();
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
