// @ts-check
/**
 * @typedef {'light' | 'dark'} ThemeMode
 * @typedef {'glassmorphism-3d' | 'glassmorphism'} GlassThemePreset
 * @typedef {{ id: GlassThemePreset; label: string; description: string }} GlassThemeOption
 */

const THEME_STORAGE_KEY = 'bp_theme_mode';
const PRESET_STORAGE_KEY = 'bp_theme_preset';

/** @type {ReadonlyArray<GlassThemeOption>} */
export const GLASS_THEME_PRESETS = Object.freeze([
  {
    id: 'glassmorphism-3d',
    label: 'Glassmorphism 3D',
    description: 'Sculpted 3D bevel highlights and deep elevated shadows',
  },
  {
    id: 'glassmorphism',
    label: 'Glassmorphism',
    description: 'Flatter frosted glass with half highlight and shadow depth',
  },
]);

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

/** @returns {GlassThemePreset} */
function detectInitialPreset() {
  if (typeof window === 'undefined') return 'glassmorphism-3d';
  try {
    const saved = localStorage.getItem(PRESET_STORAGE_KEY);
    if (saved === 'glassmorphism-3d' || saved === 'glassmorphism') return saved;
  } catch {
    // Ignore
  }
  return 'glassmorphism-3d';
}

export class ThemeCtrl {
  constructor() {
    /** @private @type {ThemeMode} */
    this._mode = detectInitialTheme();
    /** @private @type {GlassThemePreset} */
    this._preset = detectInitialPreset();
    /** @private @type {Set<() => void>} */
    this._listeners = new Set();
    /** @private @type {Set<() => void>} */
    this._presetListeners = new Set();

    /** Sub-store compatible with useStore() for subscribing to glass theme preset changes */
    this.presetStore = {
      /** @param {() => void} listener */
      subscribe: (listener) => {
        this._presetListeners.add(listener);
        return () => {
          this._presetListeners.delete(listener);
        };
      },
      /** @returns {GlassThemePreset} */
      getSnapshot: () => this._preset,
    };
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

  /** @returns {GlassThemePreset} */
  get preset() {
    return this._preset;
  }

  /** @returns {string} */
  get presetLabel() {
    const match = GLASS_THEME_PRESETS.find((item) => item.id === this._preset);
    return match ? match.label : 'Glassmorphism 3D';
  }

  apply() {
    if (typeof document !== 'undefined') {
      document.documentElement.setAttribute('data-theme', this._mode);
      document.documentElement.classList.toggle('dark', this._mode === 'dark');
      document.documentElement.setAttribute('data-glass-theme', this._preset);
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

  /** @param {GlassThemePreset} next */
  setPreset(next) {
    if (next !== 'glassmorphism-3d' && next !== 'glassmorphism') return;
    if (this._preset === next) return;
    this._preset = next;
    if (typeof localStorage !== 'undefined') {
      try {
        localStorage.setItem(PRESET_STORAGE_KEY, next);
      } catch {
        // Ignore
      }
    }
    this.apply();
    for (const listener of this._presetListeners) {
      listener();
    }
  }

  toggle() {
    this.setTheme(this._mode === 'light' ? 'dark' : 'light');
  }

  togglePreset() {
    this.setPreset(this._preset === 'glassmorphism-3d' ? 'glassmorphism' : 'glassmorphism-3d');
  }
}

export const themeCtrl = new ThemeCtrl();
