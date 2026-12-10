import { registerSW } from 'virtual:pwa-register';

export const OFFLINE_CACHE_EVENT = 'netrascreen-offline-state';

export function emitOfflineCacheState(
  state: 'caching' | 'ready' | 'unavailable',
): void {
  window.dispatchEvent(new CustomEvent(OFFLINE_CACHE_EVENT, { detail: state }));
}

export async function verifyExistingPrecache(): Promise<boolean> {
  if (
    typeof window === 'undefined' ||
    !('serviceWorker' in navigator) ||
    !('caches' in window)
  ) {
    return false;
  }
  if (!navigator.serviceWorker.controller) {
    return false;
  }
  try {
    const cacheNames = await caches.keys();
    const workboxCaches = cacheNames.filter((name) =>
      name.includes('workbox-precache'),
    );
    for (const cacheName of workboxCaches) {
      const cache = await caches.open(cacheName);
      const keys = await cache.keys();
      if (keys.length > 0) {
        return true;
      }
    }
    return false;
  } catch {
    return false;
  }
}

export function initPwaRegistration(): void {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
    emitOfflineCacheState('unavailable');
    return;
  }

  emitOfflineCacheState('caching');

  void verifyExistingPrecache().then((alreadyCached) => {
    if (alreadyCached) {
      emitOfflineCacheState('ready');
    }
  });

  registerSW({
    immediate: true,
    onOfflineReady() {
      emitOfflineCacheState('ready');
    },
    onRegisteredSW(_swUrl, registration) {
      if (!registration) {
        emitOfflineCacheState('unavailable');
        return;
      }
      if (registration.active && navigator.serviceWorker.controller) {
        void verifyExistingPrecache().then((cached) => {
          if (cached) {
            emitOfflineCacheState('ready');
          }
        });
      }
    },
    onRegisterError() {
      emitOfflineCacheState('unavailable');
    },
  });
}
