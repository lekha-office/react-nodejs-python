// @ts-check
/// <reference lib="webworker" />

const CACHE_VERSION = 'react-esm-v4';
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
  '/src/lib/utils/liquidGlass.js',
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
 * Bounded concurrency runner for precache fetches.
 * @param {string[]} items
 * @param {number} concurrency
 * @param {(item: string) => Promise<void>} worker
 */
async function runBounded(items, concurrency, worker) {
  let cursor = 0;
  const count = Math.max(1, Math.min(concurrency, items.length));
  await Promise.all(
    Array.from({ length: count }, async () => {
      while (cursor < items.length) {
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
  if (event.data && event.data.type === 'SKIP_WAITING') {
    void sw.skipWaiting();
  }
});

/**
 * @param {Request} request
 * @param {number} [timeoutMs]
 * @returns {Promise<Response>}
 */
async function fetchWithTimeout(request, timeoutMs = 2500) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(request, { signal: controller.signal });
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
          const networkRes = await fetchWithTimeout(new Request(req, { cache: 'no-store' }), 2500);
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

  // SPA Navigation: Network-First with timeout, fallback to precached shell
  if (req.mode === 'navigate') {
    event.respondWith(
      (async () => {
        try {
          const networkRes = await fetchWithTimeout(req, 2500);
          if (networkRes.ok) return networkRes;
        } catch {
          // Offline or timeout: serve precached SPA shell
        }
        const cache = await caches.open(STATIC_CACHE);
        return (
          (await cache.match('/index.html')) ||
          (await cache.match('/')) ||
          new Response('Offline', { status: 503, headers: { 'Content-Type': 'text/plain' } })
        );
      })()
    );
    return;
  }

  // Local vendor ESM files: Cache-First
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

  // Static ESM modules (/src/*, /shared/*) & assets: Stale-While-Revalidate
  event.respondWith(
    (async () => {
      const cache = await caches.open(RUNTIME_CACHE);
      const cached = (await cache.match(req)) || (await caches.match(req));
      const fetchPromise = fetch(req)
        .then((res) => {
          if (res.ok) cache.put(req, res.clone()).catch(() => {});
          return res;
        })
        .catch(() => null);

      if (cached) return cached;
      const net = await fetchPromise;
      return net || new Response('', { status: 504 });
    })()
  );
});
