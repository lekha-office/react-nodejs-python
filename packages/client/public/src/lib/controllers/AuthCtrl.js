// @ts-check
import {
  authFetch,
  clearSessionTokens,
  getAccessToken,
  setSessionTokens,
} from '../api/authFetch.js';

const USER_STORAGE_KEY = 'bp_cached_auth_user';

/**
 * @typedef {import('@boilerplate/shared-lib').AuthUser} AuthUser
 * @typedef {import('@boilerplate/shared-lib').AuthSessionResponse} AuthSessionResponse
 * @typedef {{
 *   user: AuthUser | null;
 *   loading: boolean;
 *   error: string | null;
 *   isAuthenticated: boolean;
 * }} AuthSnapshot
 */

/** @returns {AuthUser | null} */
function readCachedUser() {
  if (typeof localStorage === 'undefined') return null;
  try {
    const raw = localStorage.getItem(USER_STORAGE_KEY);
    return raw ? /** @type {AuthUser} */ (JSON.parse(raw)) : null;
  } catch {
    return null;
  }
}

/** @param {AuthUser | null} user */
function persistUser(user) {
  if (typeof localStorage === 'undefined') return;
  try {
    if (user) localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
    else localStorage.removeItem(USER_STORAGE_KEY);
  } catch {
    // Ignore
  }
}

export class AuthCtrl {
  constructor() {
    const initialUser = readCachedUser();
    /** @private @type {Set<() => void>} */
    this._listeners = new Set();
    /** @private @type {AuthSnapshot} */
    this._snapshot = {
      user: initialUser,
      loading: false,
      error: null,
      isAuthenticated: Boolean(initialUser),
    };
  }

  /** @param {() => void} listener */
  subscribe = (listener) => {
    this._listeners.add(listener);
    return () => {
      this._listeners.delete(listener);
    };
  };

  /** @returns {AuthSnapshot} */
  getSnapshot = () => this._snapshot;

  get user() {
    return this._snapshot.user;
  }

  get loading() {
    return this._snapshot.loading;
  }

  get error() {
    return this._snapshot.error;
  }

  get isAuthenticated() {
    return this._snapshot.isAuthenticated;
  }

  clearError() {
    if (this._snapshot.error !== null) {
      this._setState({ error: null });
    }
  }

  /**
   * @private
   * @param {Partial<Omit<AuthSnapshot, 'isAuthenticated'>>} patch
   */
  _setState(patch) {
    const nextUser = patch.user !== undefined ? patch.user : this._snapshot.user;
    this._snapshot = {
      ...this._snapshot,
      ...patch,
      isAuthenticated: Boolean(nextUser),
    };
    for (const listener of this._listeners) {
      listener();
    }
  }

  async checkAuth() {
    if (!getAccessToken() && !this._snapshot.user) return;
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      return;
    }

    try {
      const res = await authFetch('/api/auth/me');
      if (res.ok) {
        /** @type {import('@boilerplate/shared-lib').ApiResponse<{ user: AuthUser; csrfToken?: string }>} */
        const json = await res.json();
        if (json.success && json.data?.user) {
          persistUser(json.data.user);
          this._setState({ user: json.data.user });
          if (json.data.csrfToken) {
            setSessionTokens({ csrfToken: json.data.csrfToken });
          }
        }
      } else if (res.status === 401 || res.status === 403) {
        persistUser(null);
        clearSessionTokens();
        this._setState({ user: null });
      }
    } catch {
      // Offline blip: keep cached user
    }
  }

  /**
   * @param {string} email
   * @param {string} password
   * @returns {Promise<boolean>}
   */
  async login(email, password) {
    this._setState({ loading: true, error: null });
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        credentials: 'include',
        cache: 'no-store',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      /** @type {import('@boilerplate/shared-lib').ApiResponse<AuthSessionResponse>} */
      const json = await res.json();
      if (!res.ok || !json.success || !json.data) {
        this._setState({ error: json.error?.message || 'Login failed' });
        return false;
      }

      setSessionTokens({
        accessToken: json.data.accessToken,
        refreshToken: json.data.refreshToken ?? null,
        csrfToken: json.data.csrfToken,
      });
      persistUser(json.data.user);
      this._setState({ user: json.data.user });
      return true;
    } catch {
      this._setState({ error: 'Unable to reach server. Check your connection.' });
      return false;
    } finally {
      this._setState({ loading: false });
    }
  }

  /**
   * @param {string} email
   * @param {string} displayName
   * @param {string} password
   * @returns {Promise<boolean>}
   */
  async register(email, displayName, password) {
    this._setState({ loading: true, error: null });
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        credentials: 'include',
        cache: 'no-store',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, displayName, password }),
      });
      /** @type {import('@boilerplate/shared-lib').ApiResponse<AuthSessionResponse>} */
      const json = await res.json();
      if (!res.ok || !json.success || !json.data) {
        this._setState({ error: json.error?.message || 'Registration failed' });
        return false;
      }

      setSessionTokens({
        accessToken: json.data.accessToken,
        refreshToken: json.data.refreshToken ?? null,
        csrfToken: json.data.csrfToken,
      });
      persistUser(json.data.user);
      this._setState({ user: json.data.user });
      return true;
    } catch {
      this._setState({ error: 'Unable to reach server. Check your connection.' });
      return false;
    } finally {
      this._setState({ loading: false });
    }
  }

  async logout() {
    try {
      await fetch('/api/auth/logout', {
        method: 'POST',
        credentials: 'include',
        cache: 'no-store',
      });
    } catch {
      // Proceed with local cleanup even if offline
    }
    persistUser(null);
    clearSessionTokens();
    this._setState({ user: null });
  }
}

export const authCtrl = new AuthCtrl();
