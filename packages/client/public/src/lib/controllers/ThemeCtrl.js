// @ts-check
/**
 * @typedef {'light' | 'dark'} ThemeMode
 */

const THEME_STORAGE_KEY = 'bp_theme_mode';

/** @returns {ThemeMode} */
function detectInitialTheme() {
  if (typeof window === 'undefined') return 'light';
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'light' || saved === 'dark') return saved;
    if (window.matchMedia?.('(prefers-color-scheme: dark)').matches) {
      return 'dark';
    }
  } catch {
    // Ignore
  }
  return 'light';
}

export class ThemeCtrl {
  constructor() {
    /** @private @type {ThemeMode} */
    this._mode = detectInitialTheme();
    /** @private @type {Set<() => void>} */
    this._listeners = new Set();
  }

  /** @param {() => void} listener */
  subscribe = (listener) => {
    this._listeners.add(listener);
    return () => {
      this._listeners.delete(listener);
    };
  };

  /** @returns {ThemeMode} */
  getSnapshot = () => this._mode;

  get mode() {
    return this._mode;
  }

  apply() {
    if (typeof document !== 'undefined') {
      document.documentElement.setAttribute('data-theme', this._mode);
      document.documentElement.classList.toggle('dark', this._mode === 'dark');
    }
  }

  /** @param {ThemeMode} next */
  setTheme(next) {
    this._mode = next;
    if (typeof localStorage !== 'undefined') {
      try {
        localStorage.setItem(THEME_STORAGE_KEY, next);
      } catch {
        // Ignore
      }
    }
    this.apply();
    for (const listener of this._listeners) {
      listener();
    }
  }

  toggle() {
    this.setTheme(this._mode === 'light' ? 'dark' : 'light');
  }
}

export const themeCtrl = new ThemeCtrl();
