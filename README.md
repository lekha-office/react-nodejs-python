# React Offline-First PWA Boilerplate

A clean, production-hardened monorepo boilerplate for building **offline-first Progressive Web Apps** with **Zero-Build Browser ESM React (`htm` + import maps)**, **ExpressJS**, and an optional **Python FastAPI** sidecar.

Designed so forks can jump straight into product features with zero client compilation latency, authentication, offline storage, security guards, CI sandboxing, and hermetic testing already wired up.

---

## Architecture

- **`packages/shared-lib`** (`@boilerplate/shared-lib`): Stateless TypeScript contracts (`PublicAppConfig`, `ApiResponse`, `NoteItem`, `SyncMutation`), security allowlist validators (`assertNoSensitiveKeys`), `blockedPorts`, `sanitize`, `RateLimiter`/`AttemptLimiter`, bounded-loop utilities (`safeLoop`), and bounded concurrency (`runWithConcurrency`). Compiled ESM output is also served at `/shared/*` for browser import maps.
- **`packages/server`** (`@boilerplate/server`): Single-origin ExpressJS API + static SPA server serving `packages/client/public` and `/shared/*`, Drizzle ORM + `better-sqlite3` (WAL mode), JWT + CSRF authentication, `/app-config` single source of truth, `/api/py/*` sidecar proxy, and strict PWA `Cache-Control` partitioning.
- **`packages/client`** (`@boilerplate/client`): Zero-build React 19 ES Module SPA (`public/index.html` + `htm` tagged templates + Tailwind CSS CDN + History API router), local vendored ESM libraries (`/vendor/*`), pub/sub controllers bound via `useSyncExternalStore`, Dexie IndexedDB + durable sync queue, OPFS binary storage helper, `authFetch()` + `safeAuthFetch()`, static Service Worker (`public/service-worker.js`), PNG PWA icons + install prompt, Light/Dark semantic tokens, and TypeScript `checkJs` validation.
- **`packages/python-service`**: Decoupled FastAPI microservice (`uvicorn`, Pydantic, zero-cache middleware, `/health`, `/ready`, `/api/py/*` example endpoints) ready to extend for ML, data processing, or background tasks.

---

## Quick Start

1. **Install Node dependencies:**
   ```bash
   npm install
   ```
2. **Configure server environment (optional — defaults work out of the box in dev):**
   ```bash
   cp packages/server/env.example packages/server/.env
   ```
3. **Run development server (single-origin Express serving API + zero-build React client):**
   ```bash
   npm run dev
   ```
   - App & API server: `http://localhost:5181` (or `PORT` when configured, e.g. `3000`)

4. **Run with the Python FastAPI sidecar (optional):**
   ```bash
   npm run setup:python   # Creates packages/python-service/.venv and installs requirements.txt
   npm run dev:all        # Starts Express (5181) and python-service (5182)
   ```

---

## Built-In Proven Essentials

### 1. Shared Primitives (`packages/shared-lib/src/`)
- **Rate Limiting & Concurrency (`rateLimiter.ts`, `concurrency.ts`):** `RateLimiter` (semaphore with cooldown + `AbortSignal`), `AttemptLimiter` (sliding-window exponential lockout), and `runWithConcurrency()` (bounded async task runner).
- **Validation & Sanitization (`security.ts`, `blockedPorts.ts`, `sanitize.ts`, `safeLoop.ts`):** `assertNoSensitiveKeys()`, `WHATWG_BLOCKED_PORTS` / `validateServicePort()`, `escapeHtml()` / `stripHtml()` / `sanitizeText()`, and `createLoopGuard()` for bounded `while` loops.

### 2. Security & Server Reliability (`packages/server/src/`)
- **Single-Origin Config & Zero-Leak Policy:** Server reads `.env` (supporting bash-style `${VAR:-default}` expansion in `envExpansion.ts`) and exposes only allowlisted public settings via `GET /app-config` (`assertNoSensitiveKeys`).
- **JWT + CSRF Auth & Lockout (`authService.ts`, `authRateLimit.ts`):** Short-lived access tokens + `HttpOnly` refresh cookies + double-submit `X-CSRF-Token` verification + exponential lockout on failed logins (`429` + `Retry-After`).
- **Startup Validation & Graceful Shutdown (`envValidate.ts`, `shutdown.ts`, `getClientIp.ts`):** Validates env config on boot, resolves proxy client IPs safely, and drains HTTP/SQLite connections cleanly on `SIGINT`/`SIGTERM` (returning `503` on `/ready` during shutdown).
- **SSRF Protection (`ssrfGuard.ts`):** `validateSafeOutboundUrl()` and `isPrivateOrReservedIp()` block private/loopback/link-local IPs, cloud metadata endpoints (`169.254.169.254`), dangerous non-HTTP ports, and DNS rebinding.
- **Crash-Safe File Writes (`atomicFile.ts`):** `writeAtomicFile()` serializes concurrent writes per path with bounded locks, `fsync()`, and atomic `rename()`.
- **Structured Logger (`logger.ts`):** Leveled JSON/text logging (`Logger`, `.child()`) with automatic secret redaction (`[REDACTED]`) and circular reference protection (`[CIRCULAR]`).
- **Supervised Subprocesses (`processSupervisor.ts`):** `runSupervisedCommand()` enforces timeouts, output byte caps, `AbortSignal` cancellation, and clean `SIGTERM` → `SIGKILL` teardown.

### 3. Zero-Build React PWA & Client Resilience (`packages/client/public/`)
- **No-Compilation ESM + `htm` + Local Vendor Libraries:** Browser runs native ES Modules (`src/main.js`, `src/App.js`, `src/pages/*`) via `<script type="importmap">` mapped to local `/vendor/*` (`react`, `react-dom/client`, `htm`, `dexie`) and `/shared/*` (`@boilerplate/shared-lib`), validated with TypeScript `checkJs` + JSDoc.
- **Strict PWA Cache Partitioning & Offline Config (`service-worker.js`):** Local `/vendor/*` modules are cached for 1 year (`immutable`); explicit shell assets are precached on install while ESM modules and Tailwind CDN are cached dynamically; `GET /app-config` uses a dedicated `CONFIG_CACHE` Network-First fallback for offline boots; APIs and PWA lifecycle files (`service-worker.js`, `manifest.webmanifest`, `index.html`) emit `Cache-Control: no-store`.
- **Dexie IndexedDB + Sync Queue (`src/lib/db/clientDb.js`):** Hydrates UI immediately from local storage, queues offline or `5xx`-failed mutations, and flushes on reconnect.
- **OPFS Storage Helper (`src/lib/opfs/opfsStorage.js`):** `OpfsStorage` wraps the Origin Private File System with `navigator.locks` multi-tab coordination and filename traversal checks for large offline binary assets.
- **Resilient API Clients (`src/lib/api/authFetch.js`, `safeApi.js`):** `authFetch()` handles bearer tokens, CSRF headers, and automatic `401` token refresh; `safeAuthFetch()` and `safeJson()` prevent crashes on HTML gateway errors (`502`/`503`/`504`) and normalize errors into `SafeApiResult<T>`.
- **Installability, Downloads & Pub/Sub Utilities:** `PWAInstallButton` (with iOS Safari instructions), `DownloadService`, `ErrorCtrl`, `errorFormatter`, `clipboard`, and `InertialSwipe`.

### 4. Testing, Hygiene & CI Sandboxing
- **Hermetic Resource Trackers:** `TestResourceTracker` (`packages/server/src/testing/testResourceTracker.ts`), `ClientTestTracker` (`packages/client/public/src/lib/testing/clientTestTracker.js`), and `TestLifecycleManager` (`scripts/test-lifecycle-helper.mjs`) clean up temp directories, spawned processes, and timers; Playwright runs against single-origin Express using `tests-e2e/helpers/global-teardown.ts` and dynamic ephemeral ports (`portAllocator.ts`).
- **Git Script-Mode Linter (`scripts/lint-git-modes.sh`):** Integrated into `npm run check` (`check:modes`) to catch `*.sh` files tracked as `100644` before they fail with `spawn EACCES` on Linux CI runners.
- **Ubuntu 24.04 Docker CI Sandbox (`Dockerfile.sandbox`):** `npm run test:sandbox` and `npm run ci:sandbox` run tests inside a resource-capped (`2 vCPU`, `7GB RAM`) container mirroring GitHub Actions (`Node 22`, `Python 3`, `Playwright Chromium`).

---

## Demo Pages

- `/` — Dashboard showing live Online/Offline status, Server Config (`/app-config`), and PWA runtime state.
- `/notes` — **Offline-First Notes** demo: create, toggle, and delete notes 100% offline with IndexedDB + automatic sync queue on reconnect.
- `/offline-lab` — **PWA & Offline Diagnostics Lab**: inspect Service Worker status, CacheStorage, IndexedDB counts, OPFS files, and `/api/health`.
- `/login` — JWT + CSRF authentication (auto-seeded demo account from `.env` `TEST_USERNAME` / `TEST_PASSWORD`).
- `/settings` — Light/Dark theme switcher and local IndexedDB management.

---

## Scripts

- `npm run dev` — Build shared contracts and start Express serving API + zero-build React client
- `npm run dev:orchestrator` — Build shared contracts and start services via `scripts/dev.mjs`
- `npm run dev:all` — Start Express and `python-service` via `scripts/dev.mjs`
- `npm run dev:python` — Start `packages/python-service` standalone with hot reload
- `npm run setup:python` — Set up `packages/python-service/.venv` and install Python dependencies
- `npm run build` — Compile `shared-lib` and `server` (zero-build client needs no compilation)
- `npm run check` — Audit shell script Git modes (`check:modes`), typecheck `shared-lib` & `server`, and run `checkJs` validation on `client`
- `npm run check:modes` — Verify all tracked `*.sh` files have executable `100755` Git mode
- `npm run test` — Run Vitest unit/integration tests and Python `unittest` suite
- `npm run test:python` — Run Python microservice unit tests
- `npm run browser-test` — Run hermetic Playwright E2E tests against single-origin Express
- `npm run test:sandbox` — Run unit tests inside the Ubuntu 24.04 Docker CI sandbox
- `npm run ci:sandbox` — Run full `npm run ci` inside the Ubuntu 24.04 Docker CI sandbox
- `npm run ci` — Full build + check + unit tests + E2E tests
