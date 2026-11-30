import { describe, it, expect, afterEach } from 'vitest';
import {
  setSessionTokens,
  getAccessToken,
  getCsrfToken,
  clearSessionTokens,
} from '../public/src/lib/api/authFetch.js';
import { ThemeCtrl } from '../public/src/lib/controllers/ThemeCtrl.js';
import { ConfigCtrl, DEFAULT_PUBLIC_CONFIG } from '../public/src/lib/controllers/ConfigCtrl.js';
import { ToastCtrl } from '../public/src/lib/controllers/ToastCtrl.js';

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

  it('ToastCtrl bounds active toasts to 5, notifies subscribers, and dismisses cleanly', () => {
    const ctrl = new ToastCtrl();
    let notifications = 0;
    const unsub = ctrl.subscribe(() => {
      notifications += 1;
    });

    for (let i = 0; i < 7; i++) {
      ctrl.push(`Toast ${i}`, { variant: 'info', durationMs: 0 });
    }
    expect(ctrl.getSnapshot()).toHaveLength(5);
    expect(ctrl.getSnapshot()[0].title).toBe('Toast 2');
    expect(notifications).toBe(7);

    ctrl.dismiss(ctrl.getSnapshot()[0].id);
    expect(ctrl.getSnapshot()).toHaveLength(4);

    ctrl.clear();
    expect(ctrl.getSnapshot()).toHaveLength(0);
    unsub();
  });
});
