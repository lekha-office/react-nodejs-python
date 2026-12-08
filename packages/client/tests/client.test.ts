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
import { PwaService } from '../public/src/lib/services/pwa.js';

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

  it('ThemeCtrl notifies useSyncExternalStore subscribers on mode and surface theme style changes', () => {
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

    let styleNotifications = 0;
    const unsubStyle = ctrl.styleStore.subscribe(() => {
      styleNotifications += 1;
    });
    expect(ctrl.styleStore.getSnapshot()).toBe('glass-3d');
    expect(ctrl.activeStyleOption.label).toBe('Glassmorphism 3D');

    ctrl.setStyle('glass-flat');
    expect(ctrl.styleStore.getSnapshot()).toBe('glass-flat');
    expect(ctrl.activeStyleOption.label).toBe('Glassmorphism');
    expect(styleNotifications).toBe(1);

    ctrl.cycleStyle();
    expect(ctrl.styleStore.getSnapshot()).toBe('glass-135-3d');
    expect(ctrl.activeStyleOption.label).toBe('Glassmorphism 135Deg 3D');
    expect(styleNotifications).toBe(2);

    ctrl.cycleStyle();
    expect(ctrl.styleStore.getSnapshot()).toBe('glass-135-flat');
    expect(ctrl.activeStyleOption.label).toBe('Glassmorphism 135Deg');
    expect(styleNotifications).toBe(3);

    ctrl.cycleStyle();
    expect(ctrl.styleStore.getSnapshot()).toBe('glass-3d');
    expect(styleNotifications).toBe(4);
    unsubStyle();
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

  it('PwaService detects waiting updates, skips first-visit claim reload, and reloads when user applies update', async () => {
    const swListeners = new Map<string, Set<() => void>>();
    const regListeners = new Map<string, Set<() => void>>();
    const postedMessages: unknown[] = [];

    const waitingWorker = {
      state: 'installed',
      postMessage: (msg: unknown) => {
        postedMessages.push(msg);
        // Simulate SW activating and firing controllerchange
        for (const fn of swListeners.get('controllerchange') || []) fn();
      },
      addEventListener: () => {},
    };

    const mockReg = {
      waiting: null as unknown,
      installing: null as unknown,
      update: async () => {
        mockReg.waiting = waitingWorker;
      },
      addEventListener: (type: string, fn: () => void) => {
        if (!regListeners.has(type)) regListeners.set(type, new Set());
        regListeners.get(type)?.add(fn);
      },
      removeEventListener: (type: string, fn: () => void) => {
        regListeners.get(type)?.delete(fn);
      },
    };

    const mockSwContainer = {
      controller: null as unknown,
      register: async () => mockReg,
      addEventListener: (type: string, fn: () => void) => {
        if (!swListeners.has(type)) swListeners.set(type, new Set());
        swListeners.get(type)?.add(fn);
      },
      removeEventListener: (type: string, fn: () => void) => {
        swListeners.get(type)?.delete(fn);
      },
    };

    const originalNavigator = globalThis.navigator;
    Object.defineProperty(globalThis, 'navigator', {
      configurable: true,
      value: { onLine: true, serviceWorker: mockSwContainer },
    });

    let reloadCalls = 0;
    const svc = new PwaService({
      reloadFn: () => {
        reloadCalls += 1;
        return true;
      },
    });

    try {
      await svc.registerServiceWorker();
      expect(svc.swStatus).toBe('active');

      // Simulate first-visit clients.claim() firing controllerchange -> must NOT reload
      mockSwContainer.controller = { state: 'activated' };
      for (const fn of swListeners.get('controllerchange') || []) fn();
      expect(reloadCalls).toBe(0);

      // Simulate user or periodic check discovering a waiting update
      const status = await svc.checkForUpdate(true);
      expect(status).toBe('update_available');
      expect(svc.updateAvailable).toBe(true);

      // User clicks "Refresh Now" -> sends SKIP_WAITING and reloads cleanly
      svc.applyUpdate();
      expect(postedMessages).toEqual([{ type: 'SKIP_WAITING' }]);
      expect(reloadCalls).toBe(1);
    } finally {
      svc.destroy();
      Object.defineProperty(globalThis, 'navigator', {
        configurable: true,
        value: originalNavigator,
      });
    }
  });
});
