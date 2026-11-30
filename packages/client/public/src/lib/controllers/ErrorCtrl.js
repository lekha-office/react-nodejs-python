// @ts-check
import { sanitizeText } from '@boilerplate/shared-lib';

/**
 * @typedef {'system' | 'network'} ErrorType
 * @typedef {{ id: string; message: string; type: ErrorType; timestamp: number }} ErrorItem
 */

const MAX_ERRORS = 10;
const AUTO_DISMISS_MS = 30_000;

/**
 * Sanitized, auto-dismissing, bounded error notification pub/sub store
 * compatible with React `useSyncExternalStore`.
 */
export class ErrorCtrl {
  constructor() {
    /** @private @type {ErrorItem[]} */
    this.items = [];
    /** @private */
    this.counter = 0;
    /** @private @type {Map<string, ReturnType<typeof setTimeout>>} */
    this.timers = new Map();
    /** @private @type {Set<() => void>} */
    this.listeners = new Set();
  }

  /** @returns {ErrorItem[]} */
  get errors() {
    return this.items;
  }

  /** @param {() => void} listener */
  subscribe = (listener) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  /** @returns {ErrorItem[]} */
  getSnapshot = () => {
    return this.items;
  };

  /** @private */
  notify() {
    for (const listener of this.listeners) {
      listener();
    }
  }

  /**
   * @param {string} message
   * @param {ErrorType} [type]
   * @param {number} [autoDismissMs]
   * @returns {string}
   */
  push(message, type = 'system', autoDismissMs = AUTO_DISMISS_MS) {
    const clean = sanitizeText(message, 500) || 'An unexpected error occurred.';
    const id = `err-${++this.counter}-${Date.now()}`;
    /** @type {ErrorItem} */
    const item = { id, message: clean, type, timestamp: Date.now() };

    const next = [...this.items, item];
    if (next.length > MAX_ERRORS) {
      const removed = next.shift();
      if (removed) this.clearTimer(removed.id);
    }
    this.items = next;
    this.notify();

    if (autoDismissMs > 0 && typeof setTimeout !== 'undefined') {
      const timer = setTimeout(() => this.dismiss(id), autoDismissMs);
      this.timers.set(id, timer);
    }
    return id;
  }

  /** @param {string} id */
  dismiss(id) {
    this.clearTimer(id);
    this.items = this.items.filter((e) => e.id !== id);
    this.notify();
  }

  clear() {
    for (const id of this.timers.keys()) {
      this.clearTimer(id);
    }
    this.items = [];
    this.notify();
  }

  /**
   * @private
   * @param {string} id
   */
  clearTimer(id) {
    const timer = this.timers.get(id);
    if (timer) {
      clearTimeout(timer);
      this.timers.delete(id);
    }
  }
}

export const errorCtrl = new ErrorCtrl();
