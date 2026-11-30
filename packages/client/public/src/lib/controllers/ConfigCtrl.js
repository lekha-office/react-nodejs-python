// @ts-check
import { safeAuthFetch } from '../api/safeApi.js';

const CONFIG_STORAGE_KEY = 'bp_public_app_config';

/**
 * @typedef {import('@boilerplate/shared-lib').PublicAppConfig} PublicAppConfig
 * @typedef {{
 *   config: PublicAppConfig;
 *   loading: boolean;
 *   lastFetchedAt: string | null;
 *   source: 'default' | 'cache' | 'server';
 * }} ConfigSnapshot
 */

/** @type {PublicAppConfig} */
export const DEFAULT_PUBLIC_CONFIG = {
  appName: 'React PWA Boilerplate',
  appEnv: 'development',
  apiBaseUrl: '/api',
  version: '1.0.0',
  minClientVersion: '1.0.0',
  features: {
    offlineSync: true,
    registration: true,
    demoMode: true,
    pythonService: true,
  },
  limits: {
    maxNoteTitleLength: 120,
    maxNoteBodyLength: 4000,
    syncBatchMaxLimit: 200,
  },
};

/** @returns {PublicAppConfig | null} */
function readPersistedConfig() {
  if (typeof localStorage === 'undefined') return null;
  try {
    const raw = localStorage.getItem(CONFIG_STORAGE_KEY);
    if (!raw) return null;
    const parsed = /** @type {PublicAppConfig} */ (JSON.parse(raw));
    if (parsed && parsed.appName && parsed.features && parsed.limits) {
      return parsed;
    }
  } catch {
    // Ignore storage error
  }
  return null;
}

/** @param {PublicAppConfig} cfg */
function persistConfig(cfg) {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(CONFIG_STORAGE_KEY, JSON.stringify(cfg));
  } catch {
    // Ignore storage error
  }
}

export class ConfigCtrl {
  constructor() {
    const cached = readPersistedConfig();
    /** @private @type {Set<() => void>} */
    this._listeners = new Set();
    /** @private @type {ConfigSnapshot} */
    this._snapshot = {
      config: cached ?? DEFAULT_PUBLIC_CONFIG,
      loading: false,
      lastFetchedAt: null,
      source: cached ? 'cache' : 'default',
    };
  }

  /** @param {() => void} listener */
  subscribe = (listener) => {
    this._listeners.add(listener);
    return () => {
      this._listeners.delete(listener);
    };
  };

  /** @returns {ConfigSnapshot} */
  getSnapshot = () => this._snapshot;

  get config() {
    return this._snapshot.config;
  }

  get loading() {
    return this._snapshot.loading;
  }

  get lastFetchedAt() {
    return this._snapshot.lastFetchedAt;
  }

  get source() {
    return this._snapshot.source;
  }

  /**
   * @private
   * @param {Partial<ConfigSnapshot>} patch
   */
  _setState(patch) {
    this._snapshot = { ...this._snapshot, ...patch };
    for (const listener of this._listeners) {
      listener();
    }
  }

  /**
   * @param {boolean} [forceRefresh]
   * @returns {Promise<PublicAppConfig>}
   */
  async load(forceRefresh = false) {
    if (typeof navigator !== 'undefined' && navigator.onLine === false && !forceRefresh) {
      return this._snapshot.config;
    }

    this._setState({ loading: true });
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = controller ? setTimeout(() => controller.abort(), 3000) : null;

    try {
      /** @type {import('../api/safeApi.js').SafeApiResult<PublicAppConfig>} */
      const result = await safeAuthFetch(
        '/app-config',
        controller ? { signal: controller.signal } : {}
      );
      if (result.ok && result.data) {
        persistConfig(result.data);
        this._setState({
          config: result.data,
          source: 'server',
          lastFetchedAt: new Date().toISOString(),
        });
        return result.data;
      }
    } catch {
      // Offline or unreachable: retain cached/default config gracefully
    } finally {
      if (timer) clearTimeout(timer);
      this._setState({ loading: false });
    }

    return this._snapshot.config;
  }
}

export const configCtrl = new ConfigCtrl();
