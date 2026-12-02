// @ts-check
/**
 * @typedef {'light' | 'dark'} ThemeMode
 * @typedef {'glassmorphism-3d' | 'glassmorphism' | 'glassmorphism-135-3d' | 'glassmorphism-135'} GlassThemePreset
 * @typedef {{ id: GlassThemePreset; label: string; description: string; angle: 'top-down' | '135deg'; is3d: boolean }} GlassThemeOption
 */

const THEME_STORAGE_KEY = 'bp_theme_mode';
const PRESET_STORAGE_KEY = 'bp_theme_preset';

/** @type {ReadonlyArray<GlassThemeOption>} */
export const GLASS_THEME_PRESETS = Object.freeze([
  {
    id: 'glassmorphism-3d',
    label: 'Glassmorphism 3D',
    description: 'Classic top-down 3D bevel highlights and deep elevated shadows',
    angle: 'top-down',
    is3d: true,
  },
  {
    id: 'glassmorphism',
    label: 'Glassmorphism',
    description: 'Classic top-down flatter glass with half highlight and shadow depth',
    angle: 'top-down',
    is3d: false,
  },
  {
    id: 'glassmorphism-135-3d',
    label: 'Glassmorphism 135Deg 3D',
    description: '135° diagonal top-left highlights with full 3D bevel and shadow depth',
    angle: '135deg',
    is3d: true,
  },
  {
    id: 'glassmorphism-135',
    label: 'Glassmorphism 135Deg',
    description: '135° diagonal flatter glass with half highlight and shadow depth',
    angle: '135deg',
    is3d: false,
  },
]);

/** @type {ReadonlySet<string>} */
const VALID_PRESETS = new Set(GLASS_THEME_PRESETS.map((p) => p.id));

/**
 * @param {string | null} value
 * @returns {value is GlassThemePreset}
 */
function isValidPreset(value) {
  return typeof value === 'string' && VALID_PRESETS.has(value);
}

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
    if (isValidPreset(saved)) return saved;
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
    if (!isValidPreset(next)) return;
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
    const idx = GLASS_THEME_PRESETS.findIndex((item) => item.id === this._preset);
    const next = GLASS_THEME_PRESETS[(idx + 1) % GLASS_THEME_PRESETS.length];
    this.setPreset(next.id);
  }
}

export const themeCtrl = new ThemeCtrl();
