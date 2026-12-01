# AGENTS.md — Engineering Guardrails & Architecture Rules

This document defines the architectural boundaries, security standards, offline-first PWA rules, and testing protocols for projects built from this monorepository.

---

## 1. Monorepo Topology (`./packages`)

* **`packages/shared-lib`:**
  * Canonical TypeScript types, API contracts, and pure environment-agnostic helpers.
  * **Stateless by Design:** Never instantiate global singletons or read `process.env`. Consumers pass options/config via dependency injection.
* **`packages/server`:**
  * Express.js API + single-origin static SPA server (serving `packages/client/public`, `/vendor/*` ESM dependencies, and `/shared/*` from `packages/shared-lib/dist`), Drizzle ORM + `better-sqlite3` (WAL mode), JWT + CSRF authentication, and centralized `.env` configuration.
  * **Single Source of Truth:** Only the server reads `.env` and private config files. Client apps fetch public runtime config from `GET /app-config`.
* **`packages/client`:**
  * Zero-build browser ESM React SPA (`public/index.html` + `htm` tagged templates + `react`/`react-dom`/`dexie` local vendor ESM + Tailwind CSS CDN + History API router) requiring **no client compilation step**, validated with TypeScript `checkJs` + JSDoc (`npm run check`), and built with strict **Offline-First Architecture** (Dexie IndexedDB, durable sync queue, static Service Worker).
* **Non-TypeScript Packages (Python / Rust / etc.):**
  * Place decoupled services under `./packages/<service-name>` and integrate them into `package.json` (`concurrently`) or `scripts/dev.mjs` for unified dev orchestration.

* try to keep comments or docs in the code as to help readers/agents to understand the context better.
* run check (e.g. npm run check) to fix compile/type errors before running unit tests for the package.
* compiler flags/configs should be configured to be non-verbose which should output only errors. Compiler flags/configs should be configured to exclude irrelevant directories (e.g: ./build, ./output, ./dist, ./node_modules, ./public/vendor).
* never hardcode user home directory (e.g. /home/..., C:\Users\...) in code, documentation, and commit messages, but instead use environment variables (in .env files) or relative paths.
* in 'while' loops, add endless loop prevention, and also 'while' loop should have a timeout/abortsignal mechanism to make it cancellable. 

---

## 2. Client-Side Rules (`packages/client`)

* **Zero-Build Browser ESM & `htm`:** Author client modules as standard browser ES Modules (`// @ts-check` + JSDoc types) under `packages/client/public/src/` using `htm` (`html\`...\``) bound to `React.createElement`. Import external packages (`react`, `react-dom/client`, `htm`, `dexie`, `@boilerplate/shared-lib`) through the `<script type="importmap">` in `public/index.html` backed by local `/vendor/*` and `/shared/*` Express routes. Never introduce JSX compilation or Vite build steps in `packages/client`.
* **UI vs. Logic Separation:** Keep React page/component modules (`public/src/pages/`, `public/src/lib/components/`) focused on rendering and interaction; place business logic, IndexedDB storage, and API calls in `public/src/lib/controllers/`, `public/src/lib/services/`, and `public/src/lib/api/` using pub/sub stores bound via `useSyncExternalStore` (`useStore()`).
* **Theme Support (Light / Dark):** Every component and page must use semantic CSS variables from `public/app.css` (`--bg-primary`, `--bg-surface`, `--text-primary`, `--text-muted`, `--color-primary`, `--border-color`) paired with Tailwind `dark:*` utilities synchronized via `.dark` and `data-theme` on `<html>`. Never hardcode single-theme colors.
* **Touchscreen Text Selection Policy:** All UI text in `packages/client` must be unselectable by default (`user-select: none; -webkit-user-select: none; -webkit-touch-callout: none` in `public/app.css`) for smooth mobile and touchscreen interaction. Text **must** remain explicitly selectable with copy/paste support (`user-select: text; -webkit-user-select: text; -webkit-touch-callout: default`) inside textboxes, inputs, textareas, form fields (`input`, `textarea`, `[contenteditable]`, `[role="textbox"]`), markdown editors (`.markdown-editor`, `[data-markdown-editor]`), chat boxes (`.chat-box`, `[data-chat-box]`), info/warning/debug/error/diagnostic messages (`[role="alert"]`, `[role="status"]`, `[role="log"]`, `[data-message-type]`, `pre`, `code`), popup toast messages (`.glass-toast`), and notification messages (`.selectable-text`). Interactive buttons and navigation links must remain unselectable (`user-select: none`) even when nested inside selectable message containers.
* **Form & Input Security:** Set `autoComplete="off"`, `data-form-type="other"`, and `spellCheck={false}` on text inputs/textareas by default (except on `/` and `/login`).
* **Authenticated Requests (`authFetch`):** Always use `authFetch()` from `public/src/lib/api/authFetch.js` for authenticated API calls. It attaches `Authorization: Bearer ...`, `X-CSRF-Token` on mutations, `cache: 'no-store'`, and automatically refreshes expired access tokens on `401`.
* **Offline-First Execution:**
  * Hydrate UI immediately from IndexedDB (`clientDb`) / `localStorage`.
  * Enqueue offline or `5xx`-failed mutations in `clientDb.syncQueue` and flush automatically on `online` reconnect.
  * Retain cached user/config state during offline/5xx network blips; only clear session on explicit logout or authoritative `401`/`403` rejection.
* **Service Worker & Cache Headers:**
  * Service Worker (`public/service-worker.js`) must maintain an explicit shell precache list + runtime module/Tailwind CDN caching, use `CONFIG_CACHE` Network-First fallback for `/app-config`, and bypass `/api/*`, `/health`, `/ready`, and `/service-worker.js` requests.
  * Never cache JSON `/api/*` responses in CacheStorage.

* for client-side code, use asynchronous non-blocking async/await instead of synchronous blocking IO for network requests, and file system requests (indexeddb, opfs, etc.) to avoid blocking the main thread. 


---

## 3. Server-Side & Security Rules (`packages/server`)

* **Zero-Leak Secret Policy:** `GET /app-config` and all other endpoints must **never** expose `.env` secrets, API keys, passwords, or tokens. Use `buildPublicConfig()` + `assertNoSensitiveKeys()`.
* **Strict Zero-Cache Headers:** Dynamic API routes (`/api/*`, `/app-config`, `/health`, `/ready`) and PWA lifecycle files (`service-worker.js`, `sw.js`, `manifest.webmanifest`, `index.html`, SPA fallback) must emit `Cache-Control: no-store, no-cache, must-revalidate, proxy-revalidate, max-age=0`. Local vendored ESM modules (`/vendor/*`) emit `Cache-Control: public, max-age=31536000, immutable`, while editable client ESM source modules (`/src/*`, `/shared/*`) emit `Cache-Control: no-cache`.
* **Authentication & CSRF:** Short-lived JWT access tokens + long-lived refresh tokens in `HttpOnly` cookies (HTTPS `Secure` in production, relaxed in `APP_ENV=development` for localhost), plus double-submit `X-CSRF-Token` verification on mutating routes.
* **Async I/O & Bounds:** Use non-blocking `async/await` (`fs.promises`) in request handlers, enforce `maxDepth` on recursive filesystem walks, and guard `while` loops against infinite execution.

* for server-side code, use asynchronous non-blocking async/await (e.g. fs.promises) instead of synchronous blocking IO for server routes, handlers, and scanners to ensure high concurrency under parallel client access.
* for server-side code, create reusable functions/classes whenever possible to deduplicate. These functions/classes are for direct uses in server-side app only. Client app talks to server via API endpoints only.
* for server-side code, write clean code free of security vulnerabilities especially XSS, script injection, remote execution attack, sql injection attack, privilege escalation attack and other security vulnerabilities.


---

## 4. Testing & CI (`npm run ci`)

* All unit, integration, and Playwright E2E tests must be **hermetic and self-contained** (dynamic ports, `os.tmpdir()` sandboxes, `try...finally` / `afterAll` cleanup).
* tests must always reside strictly in the package folder that owns the functionality being tested (e.g. client app tests in packages/client, server unit tests in packages/server). Never place build scripts, integration tests, or long-running operational tests for other packages inside /packages/client or any other unrelated package, to avoid cross-package contamination and long CI timeouts.
* Standard verification pipeline:
  1. `npm run build`
  2. `npm run check`
  3. `npm run test`
  4. `npm run browser-test`

## 5. Git Rules
* Git Commit & Push Policy:
  - For goal-based mode (invoked via `/goal` slash command): After all edits and verification checks pass, the AI agent **MUST** stage changes (`git add -A`, respecting `.gitignore` and without unstaging any already-staged files), run `git commit` with a concise, descriptive summary message, and run `git push` before completing the goal.
  - If `git` reports `dubious ownership` (e.g., repository owned by another local user), retry with `git -c safe.directory="$(pwd)"` (or configure `safe.directory`). If `git commit` or `git push` is still blocked (e.g., no `.git` repository, no configured remote, `.git` permission denied, or missing credentials), explicitly report the exact `git` error in the final response instead of silently skipping it.
  - When NOT working in goal-based mode: The AI agent must NEVER automatically run `git commit` or `git push` (unless explicitly asked by the user to `git commit` and/or `git push`). All changes must be left uncommitted for manual review by default.
* Never Git Unstage: Never run `git reset`, `git restore --staged`, or any command that unstages staged files or changes. Developers frequently stage changed files for manual changes tracking. Leave staged files and staged changes as they are.
* When not working in goal-based mode, at the end of your message to user after you have done making changes to code, suggest a git commit message (bare message without git commands) in a code block for user to copy easily.
