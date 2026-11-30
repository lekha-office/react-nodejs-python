// @ts-check
import { html } from './html.js';
import { useStore } from './store.js';

/**
 * @typedef {{ pathname: string, search: string }} RouteState
 */

/**
 * Lightweight History API router with pub/sub notifications.
 */
export class HistoryRouter {
  constructor() {
    /** @private @type {Set<() => void>} */
    this._listeners = new Set();
    /** @private @type {RouteState} */
    this._snapshot = this._readLocation();
    /** @private */
    this._bound = false;
  }

  /** @private @returns {RouteState} */
  _readLocation() {
    if (typeof window === 'undefined') {
      return { pathname: '/', search: '' };
    }
    return {
      pathname: window.location.pathname || '/',
      search: window.location.search || '',
    };
  }

  /** @private */
  _notify() {
    for (const listener of this._listeners) {
      listener();
    }
  }

  /** @param {() => void} listener */
  subscribe = (listener) => {
    this.init();
    this._listeners.add(listener);
    return () => {
      this._listeners.delete(listener);
    };
  };

  /** @returns {RouteState} */
  getSnapshot = () => {
    return this._snapshot;
  };

  init() {
    if (typeof window === 'undefined' || this._bound) return;
    this._bound = true;
    window.addEventListener('popstate', () => {
      this._snapshot = this._readLocation();
      this._notify();
    });
  }

  /**
   * Navigates client-side via History API without full page reload.
   * @param {string} to
   * @param {{ replace?: boolean }} [options]
   */
  navigate(to, options = {}) {
    if (typeof window === 'undefined') {
      this._snapshot = { pathname: to, search: '' };
      this._notify();
      return;
    }

    const url = new URL(to, window.location.origin);
    if (url.origin !== window.location.origin) {
      window.location.assign(to);
      return;
    }

    const nextPath = `${url.pathname}${url.search}${url.hash}`;
    const currentPath = `${window.location.pathname}${window.location.search}${window.location.hash}`;
    if (nextPath !== currentPath) {
      if (options.replace) {
        window.history.replaceState(null, '', nextPath);
      } else {
        window.history.pushState(null, '', nextPath);
      }
      this._snapshot = this._readLocation();
      this._notify();
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  }
}

export const router = new HistoryRouter();

/**
 * React hook returning the current `{ pathname, search }`.
 * @returns {RouteState}
 */
export function useRoute() {
  return useStore(router);
}

/**
 * Semantic anchor link component that performs SPA History navigation
 * on unmodified primary clicks.
 *
 * @param {{
 *   href: string;
 *   className?: string;
 *   children?: unknown;
 *   onClick?: (e: MouseEvent) => void;
 *   [key: string]: unknown;
 * }} props
 */
export function Link({ href, className = '', children, onClick, ...rest }) {
  /** @param {MouseEvent} e */
  function handleClick(e) {
    if (onClick) onClick(e);
    if (
      e.defaultPrevented ||
      e.button !== 0 ||
      e.metaKey ||
      e.ctrlKey ||
      e.shiftKey ||
      e.altKey
    ) {
      return;
    }
    e.preventDefault();
    router.navigate(href);
  }

  return html`<a href=${href} className=${className} onClick=${handleClick} ...${rest}>${children}</a>`;
}
