// @ts-check
/// <reference lib="webworker" />

const CACHE_VERSION = 'react-esm-v10';
const STATIC_CACHE = `bp-static-${CACHE_VERSION}`;
const RUNTIME_CACHE = `bp-runtime-${CACHE_VERSION}`;
const CONFIG_CACHE = 'bp-config-v1';
const CURRENT_CACHES = new Set([STATIC_CACHE, RUNTIME_CACHE, CONFIG_CACHE]);

/** Explicit shell precache list for zero-build ESM offline boots */
const PRECACHE_URLS = [
  '/',
  '/index.html',
  '/app.css',
  '/manifest.webmanifest',
  '/favicon.svg',
  '/apple-touch-icon.png',
  '/assets/glass/canvas-light.webp?v=2',
  '/assets/glass/canvas-dark.webp?v=2',
  '/assets/glass/card-light.webp?v=2',
  '/assets/glass/card-dark.webp?v=2',
  '/assets/glass/chrome-top-light.webp?v=2',
  '/assets/glass/chrome-top-dark.webp?v=2',
  '/assets/glass/chrome-bottom-light.webp?v=2',
  '/assets/glass/chrome-bottom-dark.webp?v=2',
  '/assets/glass/sheet-light.webp?v=2',
  '/assets/glass/sheet-dark.webp?v=2',
  '/assets/glass/control-light.webp?v=2',
  '/assets/glass/control-dark.webp?v=2',
  '/assets/glass/well-light.webp?v=2',
  '/assets/glass/well-dark.webp?v=2',
  '/assets/glass-flat/card-light.webp?v=2',
  '/assets/glass-flat/card-dark.webp?v=2',
  '/assets/glass-flat/chrome-top-light.webp?v=2',
  '/assets/glass-flat/chrome-top-dark.webp?v=2',
  '/assets/glass-flat/chrome-bottom-light.webp?v=2',
  '/assets/glass-flat/chrome-bottom-dark.webp?v=2',
  '/assets/glass-flat/sheet-light.webp?v=2',
  '/assets/glass-flat/sheet-dark.webp?v=2',
  '/assets/glass-flat/control-light.webp?v=2',
  '/assets/glass-flat/control-dark.webp?v=2',
  '/assets/glass-flat/well-light.webp?v=2',
  '/assets/glass-flat/well-dark.webp?v=2',
  '/assets/glass-135-3d/card-light.webp?v=2',
  '/assets/glass-135-3d/card-dark.webp?v=2',
  '/assets/glass-135-3d/chrome-top-light.webp?v=2',
  '/assets/glass-135-3d/chrome-top-dark.webp?v=2',
  '/assets/glass-135-3d/chrome-bottom-light.webp?v=2',
  '/assets/glass-135-3d/chrome-bottom-dark.webp?v=2',
  '/assets/glass-135-3d/sheet-light.webp?v=2',
  '/assets/glass-135-3d/sheet-dark.webp?v=2',
  '/assets/glass-135-3d/control-light.webp?v=2',
  '/assets/glass-135-3d/control-dark.webp?v=2',
  '/assets/glass-135-3d/well-light.webp?v=2',
  '/assets/glass-135-3d/well-dark.webp?v=2',
  '/assets/glass-135/card-light.webp?v=2',
  '/assets/glass-135/card-dark.webp?v=2',
  '/assets/glass-135/chrome-top-light.webp?v=2',
  '/assets/glass-135/chrome-top-dark.webp?v=2',
  '/assets/glass-135/chrome-bottom-light.webp?v=2',
  '/assets/glass-135/chrome-bottom-dark.webp?v=2',
  '/assets/glass-135/sheet-light.webp?v=2',
  '/assets/glass-135/sheet-dark.webp?v=2',
  '/assets/glass-135/control-light.webp?v=2',
  '/assets/glass-135/control-dark.webp?v=2',
  '/assets/glass-135/well-light.webp?v=2',
  '/assets/glass-135/well-dark.webp?v=2',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  '/icons/icon-maskable-512.png',
  '/icons/icon-192.svg',
  '/icons/icon-512.svg',
  '/vendor/react.js',
  '/vendor/react-dom-client.js',
  '/vendor/htm.js',
  '/vendor/dexie.js',
  '/shared/index.js',
  '/shared/types.js',
  '/shared/security.js',
  '/shared/safeLoop.js',
  '/shared/concurrency.js',
  '/shared/rateLimiter.js',
  '/shared/blockedPorts.js',
  '/shared/sanitize.js',
  '/src/main.js',
  '/src/App.js',
  '/src/lib/html.js',
  '/src/lib/router.js',
  '/src/lib/store.js',
  '/src/lib/api/authFetch.js',
  '/src/lib/api/safeApi.js',
  '/src/lib/db/clientDb.js',
  '/src/lib/opfs/opfsStorage.js',
  '/src/lib/services/downloadService.js',
  '/src/lib/services/pwa.js',
  '/src/lib/controllers/AuthCtrl.js',
  '/src/lib/controllers/ConfigCtrl.js',
  '/src/lib/controllers/ErrorCtrl.js',
  '/src/lib/controllers/NotesCtrl.js',
  '/src/lib/controllers/ThemeCtrl.js',
  '/src/lib/controllers/ToastCtrl.js',
  '/src/lib/utils/clipboard.js',
  '/src/lib/utils/errorFormatter.js',
  '/src/lib/utils/inertialSwipe.js',
  '/src/lib/components/Icon.js',
  '/src/lib/components/PWAInstallButton.js',
  '/src/lib/components/OfflineIndicator.js',
  '/src/lib/components/ui/Button.js',
  '/src/lib/components/ui/Card.js',
  '/src/lib/components/ui/Input.js',
  '/src/lib/components/ui/Tabs.js',
  '/src/lib/components/ui/BottomSheet.js',
  '/src/lib/components/ui/TouchRow.js',
  '/src/lib/components/ui/StatRing.js',
  '/src/lib/components/ui/QuickActionsSheet.js',
  '/src/lib/components/ui/Switch.js',
  '/src/lib/components/ui/Skeleton.js',
  '/src/lib/components/ui/DataTable.js',
  '/src/lib/components/ui/Toast.js',
  '/src/pages/HomePage.js',
  '/src/pages/NotesPage.js',
  '/src/pages/OfflineLabPage.js',
  '/src/pages/LoginPage.js',
  '/src/pages/SettingsPage.js',
];

const sw = /** @type {ServiceWorkerGlobalScope} */ (/** @type {unknown} */ (self));

/**
 * Bounded concurrency runner for precache fetches with iteration guard.
 * @param {string[]} items
 * @param {number} concurrency
 * @param {(item: string) => Promise<void>} worker
 */
async function runBounded(items, concurrency, worker) {
  let cursor = 0;
  const maxSteps = items.length;
  const count = Math.max(1, Math.min(concurrency, items.length));
  await Promise.all(
    Array.from({ length: count }, async () => {
      let steps = 0;
      while (cursor < items.length && steps < maxSteps) {
        steps += 1;
        const idx = cursor++;
        await worker(items[idx]);
      }
    })
  );
}

/**
 * @param {string} pathname
 * @returns {boolean}
 */
function isApiOrProbePath(pathname) {
  const lower = pathname.toLowerCase();
  return (
    lower === '/api' ||
    lower.startsWith('/api/') ||
    lower === '/health' ||
    lower === '/ready' ||
    lower.endsWith('/service-worker.js') ||
    lower.endsWith('/sw.js')
  );
}

/**
 * Editable unhashed zero-build ESM modules and stylesheets must use Network-First
 * with HTTP ETag revalidation (`cache: 'no-cache'`) so online users always receive
 * updated files immediately while offline users seamlessly fall back to cached copies.
 * @param {string} pathname
 * @returns {boolean}
 */
function isAppCodeOrStylePath(pathname) {
  const lower = pathname.toLowerCase();
  if (lower.startsWith('/vendor/')) return false;
  return (
    lower.startsWith('/src/') ||
    lower.startsWith('/shared/') ||
    lower === '/app.css' ||
    lower === '/manifest.webmanifest' ||
    lower.endsWith('.js') ||
    lower.endsWith('.mjs') ||
    lower.endsWith('.css')
  );
}

/**
 * @param {URL} url
 * @returns {boolean}
 */
function isCacheableExternalAsset(url) {
  return (
    url.origin === 'https://cdn.tailwindcss.com' ||
    url.origin === 'https://fonts.googleapis.com' ||
    url.origin === 'https://fonts.gstatic.com'
  );
}

sw.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(STATIC_CACHE);
      await runBounded(PRECACHE_URLS, 4, async (url) => {
        try {
          const res = await fetch(url, { cache: 'no-store' });
          if (res.ok) {
            await cache.put(url, res.clone());
            if (url === '/') {
              await cache.put('/index.html', res.clone());
            }
          }
        } catch {
          // Skip unreachable asset during install
        }
      });
    })()
  );
});

sw.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(keys.filter((k) => !CURRENT_CACHES.has(k)).map((k) => caches.delete(k)));
      await sw.clients.claim();
    })()
  );
});

sw.addEventListener('message', (event) => {
  if (!event.data) return;
  if (event.data.type === 'SKIP_WAITING') {
    void sw.skipWaiting();
  } else if (event.data.type === 'CLEAR_APP_CACHES') {
    event.waitUntil(
      caches.keys().then((keys) => Promise.all(keys.map((k) => caches.delete(k))))
    );
  }
});

/**
 * @param {Request | string} request
 * @param {number} [timeoutMs]
 * @param {RequestCache} [cacheMode]
 * @returns {Promise<Response>}
 */
async function fetchWithTimeout(request, timeoutMs = 2500, cacheMode = 'no-cache') {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(request, { signal: controller.signal, cache: cacheMode });
  } finally {
    clearTimeout(timer);
  }
}

sw.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);

  // Cache Tailwind CDN & Google Fonts (Stale-While-Revalidate) for offline styling resilience
  if (url.origin !== sw.location.origin) {
    if (!isCacheableExternalAsset(url)) return;
    event.respondWith(
      (async () => {
        const cache = await caches.open(RUNTIME_CACHE);
        const cached = await cache.match(req);
        const networkPromise = fetch(req)
          .then((res) => {
            if (res.ok || res.type === 'opaque') {
              cache.put(req, res.clone()).catch(() => {});
            }
            return res;
          })
          .catch(() => null);
        if (cached) return cached;
        return (await networkPromise) || new Response('', { status: 504 });
      })()
    );
    return;
  }

  if (isApiOrProbePath(url.pathname)) {
    // Bypass Service Worker completely for APIs, probes, and SW scripts
    return;
  }

  // Public bootstrap config: Network-First with dedicated offline cache fallback
  if (url.pathname.toLowerCase() === '/app-config') {
    event.respondWith(
      (async () => {
        const cache = await caches.open(CONFIG_CACHE);
        try {
          const networkRes = await fetchWithTimeout(req, 2500, 'no-store');
          if (networkRes.ok) {
            cache.put(req, networkRes.clone()).catch(() => {});
            return networkRes;
          }
        } catch {
          // Offline: fall back to cached config
        }
        return (
          (await cache.match(req)) ||
          new Response(JSON.stringify({ success: false, error: { code: 'OFFLINE', message: 'Offline' } }), {
            status: 503,
            headers: { 'Content-Type': 'application/json' },
          })
        );
      })()
    );
    return;
  }

  // SPA Navigation: Network-First with no-cache revalidation, update shell cache on success,
  // and fall back to precached shell when offline.
  if (req.mode === 'navigate') {
    event.respondWith(
      (async () => {
        const staticCache = await caches.open(STATIC_CACHE);
        try {
          const networkRes = await fetchWithTimeout(req, 2500, 'no-cache');
          if (networkRes.ok) {
            staticCache.put('/index.html', networkRes.clone()).catch(() => {});
            return networkRes;
          }
        } catch {
          // Offline or timeout: serve precached SPA shell
        }
        return (
          (await staticCache.match('/index.html')) ||
          (await staticCache.match('/')) ||
          new Response('Offline', { status: 503, headers: { 'Content-Type': 'text/plain' } })
        );
      })()
    );
    return;
  }

  // Local vendor ESM files: Cache-First (immutable dependencies)
  if (url.pathname.startsWith('/vendor/')) {
    event.respondWith(
      (async () => {
        const cache = await caches.open(STATIC_CACHE);
        const cached = await cache.match(req);
        if (cached) return cached;
        const networkRes = await fetch(req);
        if (networkRes.ok) {
          cache.put(req, networkRes.clone()).catch(() => {});
        }
        return networkRes;
      })()
    );
    return;
  }

  // Editable app source (/src/*, /shared/*) & stylesheets (/app.css):
  // Network-First with HTTP revalidation (`cache: 'no-cache'`) so updated files take effect immediately
  // online, while still serving cached modules seamlessly when offline.
  if (isAppCodeOrStylePath(url.pathname)) {
    event.respondWith(
      (async () => {
        const runtimeCache = await caches.open(RUNTIME_CACHE);
        try {
          const networkRes = await fetchWithTimeout(req, 2500, 'no-cache');
          if (networkRes.ok) {
            runtimeCache.put(req, networkRes.clone()).catch(() => {});
            return networkRes;
          }
        } catch {
          // Offline or network timeout: fall back to cached copy
        }
        const staticCache = await caches.open(STATIC_CACHE);
        return (
          (await runtimeCache.match(req)) ||
          (await staticCache.match(req)) ||
          new Response('', { status: 504 })
        );
      })()
    );
    return;
  }

  // Static images/icons: Stale-While-Revalidate
  event.respondWith(
    (async () => {
      const runtimeCache = await caches.open(RUNTIME_CACHE);
      const staticCache = await caches.open(STATIC_CACHE);
      const cached = (await runtimeCache.match(req)) || (await staticCache.match(req));
      const fetchPromise = fetch(req)
        .then((res) => {
          if (res.ok) runtimeCache.put(req, res.clone()).catch(() => {});
          return res;
        })
        .catch(() => null);

      if (cached) return cached;
      const net = await fetchPromise;
      return net || new Response('', { status: 504 });
    })()
  );
});
