import { describe, it, expect, afterEach } from 'vitest';
import {
  setSessionTokens,
  getAccessToken,
  getCsrfToken,
  clearSessionTokens,
} from '../public/src/lib/api/authFetch.js';
import { ThemeCtrl } from '../public/src/lib/controllers/ThemeCtrl.js';
import { ConfigCtrl, DEFAULT_PUBLIC_CONFIG } from '../public/src/lib/controllers/ConfigCtrl.js';

describe('client authFetch & pub/sub controller stores', () => {
  afterEach(() => {
    clearSessionTokens();
  });

  it('stores and clears in-memory session and CSRF tokens cleanly', () => {
    setSessionTokens({ accessToken: 'acc-123', refreshToken: 'ref-456', csrfToken: 'csrf-789' });
    expect(getAccessToken()).toBe('acc-123');
    expect(getCsrfToken()).toBe('csrf-789');

    clearSessionTokens();
    expect(getAccessToken()).toBeNull();
    expect(getCsrfToken()).toBeNull();
  });

  it('ThemeCtrl notifies useSyncExternalStore subscribers on toggle', () => {
    const ctrl = new ThemeCtrl();
    let notifications = 0;
    const unsub = ctrl.subscribe(() => {
      notifications += 1;
    });

    const initial = ctrl.getSnapshot();
    ctrl.toggle();
    expect(ctrl.getSnapshot()).toBe(initial === 'light' ? 'dark' : 'light');
    expect(notifications).toBe(1);

    unsub();
    ctrl.toggle();
    expect(notifications).toBe(1);
  });

  it('ConfigCtrl initializes with React PWA Boilerplate defaults', () => {
    const ctrl = new ConfigCtrl();
    expect(ctrl.getSnapshot().config.appName).toBe(DEFAULT_PUBLIC_CONFIG.appName);
    expect(ctrl.getSnapshot().config.appName).toBe('React PWA Boilerplate');
  });
});
