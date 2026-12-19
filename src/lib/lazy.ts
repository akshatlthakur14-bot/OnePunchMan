import { lazy, type ComponentType } from 'react';

const RELOAD_KEY = 'forge:chunk-reload';

/** True for the errors browsers throw when a code-split file can't be loaded. */
export function isChunkLoadError(error: unknown): boolean {
  const msg = error instanceof Error ? `${error.name} ${error.message}` : '';
  return /dynamically imported module|Importing a module script failed|ChunkLoadError|Loading chunk|error loading dynamically/i.test(
    msg,
  );
}

/**
 * After a new deploy, an old open tab (or an old offline cache) can ask for page
 * files that no longer exist. Reload once to pick up the latest version.
 */
export function reloadForNewVersion(): boolean {
  try {
    if (sessionStorage.getItem(RELOAD_KEY)) return false;
    sessionStorage.setItem(RELOAD_KEY, '1');
  } catch {
    // Storage unavailable: still reload once.
  }
  window.location.reload();
  return true;
}

/** Clears the one-shot reload guard once the app has started successfully. */
export function markAppLoaded() {
  try {
    sessionStorage.removeItem(RELOAD_KEY);
  } catch {
    // ignore
  }
}

/** React.lazy that recovers from stale code-split files by reloading once. */
export function lazyPage<T extends ComponentType<object>>(
  load: () => Promise<{ default: T }>,
) {
  return lazy(() =>
    load().catch((error: unknown) => {
      if (isChunkLoadError(error) && reloadForNewVersion())
        return new Promise<{ default: T }>(() => {});
      throw error;
    }),
  );
}
