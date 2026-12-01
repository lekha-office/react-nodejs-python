// @ts-check
/**
 * @typedef {Event & {
 *   prompt: () => Promise<void>;
 *   userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
 * }} BeforeInstallPromptEvent
 */

/**
 * @typedef {'unsupported' | 'registering' | 'active' | 'error'} SwStatus
 */

/**
 * @typedef {'update_available' | 'up_to_date' | 'unsupported' | 'error'} UpdateCheckResult
 */

/**
 * @typedef {{
 *   isOnline: boolean;
 *   installAvailable: boolean;
 *   isStandalone: boolean;
 *   isIOS: boolean;
 *   updateAvailable: boolean;
 *   checkingUpdate: boolean;
 *   swStatus: SwStatus;
 *   registration: ServiceWorkerRegistration | null;
 * }} PwaSnapshot
 */

const RELOAD_TIMESTAMP_KEY = 'bp_pwa_last_reload';
const RELOAD_ATTEMPTS_KEY = 'bp_pwa_reload_count';
const LOOP_WINDOW_MS = 20_000;
const MAX_RAPID_RELOADS = 2;
const AUTO_UPDATE_CHECK_INTERVAL_MS = 5 * 60 * 1000;
const VISIBILITY_THROTTLE_MS = 15_000;

/**
 * @param {boolean} [force]
 * @returns {boolean}
 */
export function safeReload(force = false) {
  if (force) {
    try {
      sessionStorage.removeItem(RELOAD_ATTEMPTS_KEY);
      sessionStorage.removeItem(RELOAD_TIMESTAMP_KEY);
    } catch {
      // Ignore
    }
    if (typeof window !== 'undefined') window.location.reload();
    return true;
  }

  try {
    const now = Date.now();
    const last = parseInt(sessionStorage.getItem(RELOAD_TIMESTAMP_KEY) || '0', 10);
    let attempts = parseInt(sessionStorage.getItem(RELOAD_ATTEMPTS_KEY) || '0', 10);
    attempts = now - last < LOOP_WINDOW_MS ? attempts + 1 : 1;
    sessionStorage.setItem(RELOAD_TIMESTAMP_KEY, String(now));
    sessionStorage.setItem(RELOAD_ATTEMPTS_KEY, String(attempts));

    if (attempts > MAX_RAPID_RELOADS) {
      console.warn('[PwaService] Reload suppressed by circuit breaker.');
      return false;
    }
  } catch {
    // Ignore
  }

  if (typeof window !== 'undefined') window.location.reload();
  return true;
}

export class PwaService {
  /**
   * @param {{ reloadFn?: (force?: boolean) => boolean }} [deps]
   */
  constructor(deps = {}) {
    /** @private */
    this._reloadFn = deps.reloadFn || safeReload;
    /** @private @type {BeforeInstallPromptEvent | null} */
    this._installEvent = null;
    /** @private @type {ServiceWorker | null} */
    this._waitingWorker = null;
    /** @private */
    this._started = false;
    /** @private */
    this._hadInitialController = false;
    /** @private */
    this._userRequestedUpdate = false;
    /** @private */
    this._reloading = false;
    /** @private */
    this._lastUpdateCheckAt = 0;
    /** @private @type {ReturnType<typeof setInterval> | null} */
    this._updateTimer = null;
    /** @private @type {ReturnType<typeof setTimeout> | null} */
    this._applyFallbackTimer = null;
    /** @private @type {Array<() => void>} */
    this._cleanups = [];
    /** @private @type {Set<() => void>} */
    this._listeners = new Set();

    /** @private @type {PwaSnapshot} */
    this._snapshot = {
      isOnline: typeof navigator !== 'undefined' ? navigator.onLine : true,
      installAvailable: false,
      isStandalone: false,
      isIOS: false,
      updateAvailable: false,
      checkingUpdate: false,
      swStatus: 'registering',
      registration: null,
    };
  }

  /** @param {() => void} listener */
  subscribe = (listener) => {
    this._listeners.add(listener);
    return () => {
      this._listeners.delete(listener);
    };
  };

  /** @returns {PwaSnapshot} */
  getSnapshot = () => this._snapshot;

  get isOnline() {
    return this._snapshot.isOnline;
  }

  get installAvailable() {
    return this._snapshot.installAvailable;
  }

  get isStandalone() {
    return this._snapshot.isStandalone;
  }

  get isIOS() {
    return this._snapshot.isIOS;
  }

  get updateAvailable() {
    return this._snapshot.updateAvailable;
  }

  get checkingUpdate() {
    return this._snapshot.checkingUpdate;
  }

  get swStatus() {
    return this._snapshot.swStatus;
  }

  get registration() {
    return this._snapshot.registration;
  }

  /**
   * @private
   * @param {Partial<PwaSnapshot>} patch
   */
  _setState(patch) {
    this._snapshot = { ...this._snapshot, ...patch };
    for (const listener of this._listeners) {
      listener();
    }
  }

  /**
   * @private
   * @param {ServiceWorkerRegistration} reg
   */
  _bindRegistration(reg) {
    const markWaiting = (/** @type {ServiceWorker} */ worker) => {
      this._waitingWorker = worker;
      this._setState({ updateAvailable: true });
    };

    if (reg.waiting) {
      markWaiting(reg.waiting);
    }

    const onUpdateFound = () => {
      const newWorker = reg.installing;
      if (!newWorker) return;
      newWorker.addEventListener('statechange', () => {
        if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
          markWaiting(newWorker);
        }
      });
    };
    reg.addEventListener('updatefound', onUpdateFound);
    this._cleanups.push(() => reg.removeEventListener('updatefound', onUpdateFound));
  }

  init() {
    if (typeof window === 'undefined' || this._started) return;
    this._started = true;

    const ua = window.navigator.userAgent?.toLowerCase() || '';
    const isIOS =
      /iphone|ipad|ipod/.test(ua) ||
      (window.navigator.platform === 'MacIntel' && window.navigator.maxTouchPoints > 1);

    this._setState({
      isOnline: navigator.onLine,
      isIOS,
      isStandalone:
        Boolean(window.matchMedia?.('(display-mode: standalone)').matches) ||
        Boolean(/** @type {{ standalone?: boolean }} */ (navigator).standalone),
    });

    const onOnline = () => {
      this._setState({ isOnline: true });
      void this.checkForUpdate(false);
    };
    const onOffline = () => {
      this._setState({ isOnline: false });
    };
    const onBeforeInstall = (/** @type {Event} */ e) => {
      e.preventDefault();
      this._installEvent = /** @type {BeforeInstallPromptEvent} */ (e);
      this._setState({ installAvailable: true });
    };
    const onAppInstalled = () => {
      this._installEvent = null;
      this._setState({ installAvailable: false, isStandalone: true });
    };
    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        const now = Date.now();
        if (now - this._lastUpdateCheckAt >= VISIBILITY_THROTTLE_MS) {
          void this.checkForUpdate(false);
        }
      }
    };

    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onAppInstalled);
    document.addEventListener('visibilitychange', onVisibilityChange);

    this._cleanups.push(() => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onAppInstalled);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    });

    void this.registerServiceWorker();
  }

  /** @private */
  async registerServiceWorker() {
    if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) {
      this._setState({ swStatus: 'unsupported' });
      return;
    }

    try {
      this._hadInitialController = Boolean(navigator.serviceWorker.controller);

      const onControllerChange = () => {
        // Reload when replacing an existing controller OR when user clicked "Refresh Now",
        // but avoid interrupting a user's very first page load during initial clients.claim().
        if ((this._hadInitialController || this._userRequestedUpdate) && !this._reloading) {
          this._reloading = true;
          if (this._applyFallbackTimer) {
            clearTimeout(this._applyFallbackTimer);
            this._applyFallbackTimer = null;
          }
          this._reloadFn(this._userRequestedUpdate);
        }
      };

      navigator.serviceWorker.addEventListener('controllerchange', onControllerChange);
      this._cleanups.push(() =>
        navigator.serviceWorker.removeEventListener('controllerchange', onControllerChange)
      );

      const reg = await navigator.serviceWorker.register('/service-worker.js', {
        scope: '/',
        updateViaCache: 'none',
      });
      this._setState({ registration: reg, swStatus: 'active' });
      this._bindRegistration(reg);

      // Immediately probe for updates on returning sessions
      this._lastUpdateCheckAt = Date.now();
      reg.update().catch(() => {});

      this._updateTimer = setInterval(() => {
        void this.checkForUpdate(false);
      }, AUTO_UPDATE_CHECK_INTERVAL_MS);
    } catch {
      this._setState({ swStatus: 'error' });
    }
  }

  /**
   * Actively ask the browser to re-fetch /service-worker.js and detect a waiting update.
   * @param {boolean} [showBusy]
   * @returns {Promise<UpdateCheckResult>}
   */
  async checkForUpdate(showBusy = true) {
    const reg = this._snapshot.registration;
    if (!reg) {
      return this._snapshot.swStatus === 'unsupported' ? 'unsupported' : 'error';
    }
    this._lastUpdateCheckAt = Date.now();
    if (showBusy) {
      this._setState({ checkingUpdate: true });
    }
    try {
      await reg.update();
      if (reg.waiting) {
        this._waitingWorker = reg.waiting;
        this._setState({ updateAvailable: true, checkingUpdate: false });
        return 'update_available';
      }
      if (reg.installing) {
        const installing = reg.installing;
        await new Promise((resolve) => {
          const timer = setTimeout(resolve, 4000);
          installing.addEventListener('statechange', () => {
            if (installing.state === 'installed' || installing.state === 'redundant') {
              clearTimeout(timer);
              resolve(undefined);
            }
          });
        });
        if (reg.waiting) {
          this._waitingWorker = reg.waiting;
          this._setState({ updateAvailable: true, checkingUpdate: false });
          return 'update_available';
        }
      }
      if (showBusy) {
        this._setState({ checkingUpdate: false });
      }
      return this._snapshot.updateAvailable ? 'update_available' : 'up_to_date';
    } catch {
      if (showBusy) {
        this._setState({ checkingUpdate: false });
      }
      return 'error';
    }
  }

  /** @returns {Promise<boolean>} */
  async promptInstall() {
    if (!this._installEvent) return false;
    await this._installEvent.prompt();
    const { outcome } = await this._installEvent.userChoice;
    this._installEvent = null;
    this._setState({ installAvailable: false });
    return outcome === 'accepted';
  }

  applyUpdate() {
    this._userRequestedUpdate = true;
    const worker = this._waitingWorker || this._snapshot.registration?.waiting || null;
    this._setState({ updateAvailable: false });

    if (worker) {
      worker.postMessage({ type: 'SKIP_WAITING' });
      // Fallback reload if controllerchange does not fire within 2s
      if (this._applyFallbackTimer) clearTimeout(this._applyFallbackTimer);
      this._applyFallbackTimer = setTimeout(() => {
        if (!this._reloading) {
          this._reloading = true;
          this._reloadFn(true);
        }
      }, 2000);
    } else {
      this._reloading = true;
      this._reloadFn(true);
    }
  }

  destroy() {
    if (this._updateTimer) {
      clearInterval(this._updateTimer);
      this._updateTimer = null;
    }
    if (this._applyFallbackTimer) {
      clearTimeout(this._applyFallbackTimer);
      this._applyFallbackTimer = null;
    }
    for (const cleanup of this._cleanups) {
      cleanup();
    }
    this._cleanups = [];
    this._started = false;
  }
}

export const pwaService = new PwaService();
