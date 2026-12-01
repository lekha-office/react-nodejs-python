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
 * @typedef {{
 *   isOnline: boolean;
 *   installAvailable: boolean;
 *   isStandalone: boolean;
 *   isIOS: boolean;
 *   updateAvailable: boolean;
 *   swStatus: SwStatus;
 *   registration: ServiceWorkerRegistration | null;
 * }} PwaSnapshot
 */

const RELOAD_TIMESTAMP_KEY = 'bp_pwa_last_reload';
const RELOAD_ATTEMPTS_KEY = 'bp_pwa_reload_count';
const LOOP_WINDOW_MS = 20_000;
const MAX_RAPID_RELOADS = 2;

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
  constructor() {
    /** @private @type {BeforeInstallPromptEvent | null} */
    this._installEvent = null;
    /** @private @type {ServiceWorker | null} */
    this._waitingWorker = null;
    /** @private */
    this._started = false;
    /** @private @type {ReturnType<typeof setInterval> | null} */
    this._updateTimer = null;
    /** @private @type {Set<() => void>} */
    this._listeners = new Set();

    /** @private @type {PwaSnapshot} */
    this._snapshot = {
      isOnline: typeof navigator !== 'undefined' ? navigator.onLine : true,
      installAvailable: false,
      isStandalone: false,
      isIOS: false,
      updateAvailable: false,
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

    window.addEventListener('online', () => {
      this._setState({ isOnline: true });
    });
    window.addEventListener('offline', () => {
      this._setState({ isOnline: false });
    });

    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      this._installEvent = /** @type {BeforeInstallPromptEvent} */ (e);
      this._setState({ installAvailable: true });
    });

    window.addEventListener('appinstalled', () => {
      this._installEvent = null;
      this._setState({ installAvailable: false, isStandalone: true });
    });

    void this.registerServiceWorker();
  }

  /** @private */
  async registerServiceWorker() {
    if (!('serviceWorker' in navigator)) {
      this._setState({ swStatus: 'unsupported' });
      return;
    }

    try {
      const hadController = Boolean(navigator.serviceWorker.controller);
      const reg = await navigator.serviceWorker.register('/service-worker.js', {
        scope: '/',
        updateViaCache: 'none',
      });
      this._setState({ registration: reg, swStatus: 'active' });

      if (reg.waiting) {
        this._waitingWorker = reg.waiting;
        this._setState({ updateAvailable: true });
      }

      reg.addEventListener('updatefound', () => {
        const newWorker = reg.installing;
        if (!newWorker) return;
        newWorker.addEventListener('statechange', () => {
          if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
            this._waitingWorker = newWorker;
            this._setState({ updateAvailable: true });
          }
        });
      });

      navigator.serviceWorker.addEventListener('controllerchange', () => {
        // Only reload when replacing an already-active Service Worker controller,
        // not during initial first-visit clients.claim() activation.
        if (hadController) {
          safeReload(false);
        }
      });

      this._updateTimer = setInterval(() => {
        reg.update().catch(() => {});
      }, 30 * 60 * 1000);
    } catch {
      this._setState({ swStatus: 'error' });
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
    if (this._waitingWorker) {
      this._waitingWorker.postMessage({ type: 'SKIP_WAITING' });
    } else {
      safeReload(true);
    }
  }

  destroy() {
    if (this._updateTimer) {
      clearInterval(this._updateTimer);
      this._updateTimer = null;
    }
  }
}

export const pwaService = new PwaService();
