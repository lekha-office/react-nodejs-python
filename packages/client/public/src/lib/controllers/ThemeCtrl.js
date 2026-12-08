// @ts-check
/**
 * @typedef {'light' | 'dark'} ThemeMode
 * @typedef {'glass-3d' | 'glass-flat' | 'glass-135-3d' | 'glass-135-flat'} ThemeStyle
 * @typedef {{ id: ThemeStyle; label: string; shortLabel: string; description: string }} ThemeStyleOption
 */

const THEME_STORAGE_KEY = 'bp_theme_mode';
const THEME_STYLE_STORAGE_KEY = 'bp_theme_style';

/** @type {ReadonlyArray<ThemeStyleOption>} */
export const THEME_STYLE_OPTIONS = Object.freeze([
  {
    id: 'glass-3d',
    label: 'Glassmorphism 3D',
    shortLabel: 'Glass 3D',
    description: 'Top-down 3D specular rim highlights and layered depth',
  },
  {
    id: 'glass-flat',
    label: 'Glassmorphism',
    shortLabel: 'Glassmorphism',
    description: 'Top-down flatter frosted plane with half highlight and shadow',
  },
  {
    id: 'glass-135-3d',
    label: 'Glassmorphism 135Deg 3D',
    shortLabel: '135Deg 3D',
    description: '135° diagonal 3D specular rim highlights and directional depth',
  },
  {
    id: 'glass-135-flat',
    label: 'Glassmorphism 135Deg',
    shortLabel: '135Deg',
    description: '135° diagonal flatter frosted plane with half highlight and shadow',
  },
]);

/** @type {ReadonlySet<string>} */
const VALID_STYLES = new Set(THEME_STYLE_OPTIONS.map((o) => o.id));

/**
 * @param {string | null} value
 * @returns {value is ThemeStyle}
 */
function isValidStyle(value) {
  return typeof value === 'string' && VALID_STYLES.has(value);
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
    // Ignore storage access errors in restricted contexts
  }
  return 'light';
}

/** @returns {ThemeStyle} */
function detectInitialThemeStyle() {
  if (typeof window === 'undefined') return 'glass-3d';
  try {
    const saved = localStorage.getItem(THEME_STYLE_STORAGE_KEY);
    if (isValidStyle(saved)) return saved;
  } catch {
    // Ignore storage access errors in restricted contexts
  }
  return 'glass-3d';
}

/**
 * Reactive theme controller synchronizing Light/Dark (`data-theme` + `.dark`),
 * surface theme (`data-theme-style`), and `<meta name="theme-color">` on `<html>`.
 */
export class ThemeCtrl {
  constructor() {
    /** @private @type {ThemeMode} */
    this._mode = detectInitialTheme();
    /** @private @type {ThemeStyle} */
    this._style = detectInitialThemeStyle();
    /** @private @type {Set<() => void>} */
    this._listeners = new Set();
    /** @private @type {Set<() => void>} */
    this._styleListeners = new Set();

    /** Sub-store compatible with useStore() for subscribing to surface theme style changes */
    this.styleStore = {
      /** @param {() => void} listener */
      subscribe: (listener) => {
        this._styleListeners.add(listener);
        return () => {
          this._styleListeners.delete(listener);
        };
      },
      /** @returns {ThemeStyle} */
      getSnapshot: () => this._style,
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

  /** @returns {ThemeMode} */
  get mode() {
    return this._mode;
  }

  /** @returns {ThemeStyle} */
  get style() {
    return this._style;
  }

  /** @returns {ThemeStyleOption} */
  get activeStyleOption() {
    return THEME_STYLE_OPTIONS.find((opt) => opt.id === this._style) || THEME_STYLE_OPTIONS[0];
  }

  apply() {
    if (typeof document !== 'undefined') {
      const isDark = this._mode === 'dark';
      document.documentElement.setAttribute('data-theme', this._mode);
      document.documentElement.setAttribute('data-theme-style', this._style);
      document.documentElement.classList.toggle('dark', isDark);
      const themeMeta = document.querySelector('meta[name="theme-color"]');
      if (themeMeta) {
        themeMeta.setAttribute('content', isDark ? '#181e2b' : '#eef2f8');
      }
    }
  }

  /** @param {ThemeMode} next */
  setTheme(next) {
    this._mode = next;
    if (typeof localStorage !== 'undefined') {
      try {
        localStorage.setItem(THEME_STORAGE_KEY, next);
      } catch {
        // Ignore storage write errors
      }
    }
    this.apply();
    for (const listener of this._listeners) {
      listener();
    }
  }

  /** @param {ThemeStyle} next */
  setStyle(next) {
    if (!isValidStyle(next)) return;
    if (this._style === next) return;
    this._style = next;
    if (typeof localStorage !== 'undefined') {
      try {
        localStorage.setItem(THEME_STYLE_STORAGE_KEY, next);
      } catch {
        // Ignore storage write errors
      }
    }
    this.apply();
    for (const listener of this._styleListeners) {
      listener();
    }
  }

  toggle() {
    this.setTheme(this._mode === 'light' ? 'dark' : 'light');
  }

  cycleStyle() {
    const idx = THEME_STYLE_OPTIONS.findIndex((item) => item.id === this._style);
    const next = THEME_STYLE_OPTIONS[(idx + 1) % THEME_STYLE_OPTIONS.length];
    this.setStyle(next.id);
  }
}

export const themeCtrl = new ThemeCtrl();
