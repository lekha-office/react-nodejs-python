// @ts-check
import { sanitizeText } from '@boilerplate/shared-lib';

/**
 * @typedef {'info' | 'success' | 'warning' | 'error'} ToastVariant
 * @typedef {{
 *   id: string;
 *   title: string;
 *   description?: string;
 *   variant: ToastVariant;
 *   createdAt: number;
 * }} ToastItem
 */

const MAX_TOASTS = 5;

/**
 * Pub/sub toast notification store (Sonner-style feedback stack)
 * bound to React components via `useStore()`.
 */
export class ToastCtrl {
  constructor() {
    /** @private @type {ToastItem[]} */
    this._toasts = [];
    /** @private @type {Set<() => void>} */
    this._listeners = new Set();
    /** @private @type {Map<string, ReturnType<typeof setTimeout>>} */
    this._timers = new Map();
  }

  /** @param {() => void} listener */
  subscribe = (listener) => {
    this._listeners.add(listener);
    return () => {
      this._listeners.delete(listener);
    };
  };

  /** @returns {ToastItem[]} */
  getSnapshot = () => this._toasts;

  get toasts() {
    return this._toasts;
  }

  /**
   * @param {string} title
   * @param {{ description?: string; variant?: ToastVariant; durationMs?: number }} [options]
   * @returns {string}
   */
  push(title, options = {}) {
    const cleanTitle = sanitizeText(title, 180);
    if (!cleanTitle) return '';

    const cleanDescription = options.description ? sanitizeText(options.description, 260) : undefined;
    const variant = options.variant || 'info';
    const durationMs = options.durationMs ?? 3800;

    const id =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `toast-${Date.now()}-${Math.random().toString(16).slice(2)}`;

    /** @type {ToastItem} */
    const item = {
      id,
      title: cleanTitle,
      description: cleanDescription,
      variant,
      createdAt: Date.now(),
    };

    const next = [...this._toasts, item];
    if (next.length > MAX_TOASTS) {
      const removed = next.shift();
      if (removed) this._clearTimer(removed.id);
    }

    this._toasts = next;
    this._emit();

    if (durationMs > 0) {
      const timer = setTimeout(() => {
        this.dismiss(id);
      }, durationMs);
      this._timers.set(id, timer);
    }

    return id;
  }

  /** @param {string} title @param {string} [description] */
  success(title, description) {
    return this.push(title, { description, variant: 'success' });
  }

  /** @param {string} title @param {string} [description] */
  info(title, description) {
    return this.push(title, { description, variant: 'info' });
  }

  /** @param {string} title @param {string} [description] */
  warning(title, description) {
    return this.push(title, { description, variant: 'warning' });
  }

  /** @param {string} title @param {string} [description] */
  error(title, description) {
    return this.push(title, { description, variant: 'error', durationMs: 5500 });
  }

  /** @param {string} id */
  dismiss(id) {
    this._clearTimer(id);
    const next = this._toasts.filter((t) => t.id !== id);
    if (next.length !== this._toasts.length) {
      this._toasts = next;
      this._emit();
    }
  }

  clear() {
    for (const id of this._timers.keys()) {
      this._clearTimer(id);
    }
    if (this._toasts.length > 0) {
      this._toasts = [];
      this._emit();
    }
  }

  /** @private @param {string} id */
  _clearTimer(id) {
    const t = this._timers.get(id);
    if (t) {
      clearTimeout(t);
      this._timers.delete(id);
    }
  }

  /** @private */
  _emit() {
    for (const listener of this._listeners) {
      listener();
    }
  }
}

export const toastCtrl = new ToastCtrl();
