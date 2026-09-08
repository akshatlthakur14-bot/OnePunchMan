import type { StateStorage } from 'zustand/middleware';

/**
 * Storage adapter boundary.
 *
 * Phase 1 persists to localStorage. The interface is intentionally the
 * minimal key/value contract so the same store can be backed by IndexedDB
 * (async) or a remote API later without touching application code.
 */
export interface ForgeStorage extends StateStorage {
  readonly name: string;
}

export const STORAGE_KEY = 'forge:v1';

export function createLocalStorage(): ForgeStorage {
  return {
    name: 'localStorage',
    getItem: (key) => {
      try {
        return globalThis.localStorage?.getItem(key) ?? null;
      } catch {
        return null;
      }
    },
    setItem: (key, value) => {
      try {
        globalThis.localStorage?.setItem(key, value);
      } catch (err) {
        // Quota exceeded or private mode: surface to the app via an event.
        globalThis.dispatchEvent?.(
          new CustomEvent('forge:storage-error', { detail: err }),
        );
      }
    },
    removeItem: (key) => {
      try {
        globalThis.localStorage?.removeItem(key);
      } catch {
        /* ignore */
      }
    },
  };
}

export function createMemoryStorage(): ForgeStorage {
  const map = new Map<string, string>();
  return {
    name: 'memory',
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => {
      map.set(key, value);
    },
    removeItem: (key) => {
      map.delete(key);
    },
  };
}

export function createStorage(): ForgeStorage {
  if (typeof window !== 'undefined' && 'localStorage' in window) {
    return createLocalStorage();
  }
  return createMemoryStorage();
}
