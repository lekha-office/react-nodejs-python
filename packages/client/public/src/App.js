// @ts-check
import { useEffect, useState } from 'react';
import { html } from './lib/html.js';
import { useStore } from './lib/store.js';
import { Link, router, useRoute } from './lib/router.js';
import { configCtrl } from './lib/controllers/ConfigCtrl.js';
import { authCtrl } from './lib/controllers/AuthCtrl.js';
import { themeCtrl } from './lib/controllers/ThemeCtrl.js';
import { notesCtrl } from './lib/controllers/NotesCtrl.js';
import { pwaService } from './lib/services/pwa.js';
import { initLiquidGlass } from './lib/utils/liquidGlass.js';
import { Icon } from './lib/components/Icon.js';
import { PWAInstallButton } from './lib/components/PWAInstallButton.js';
import { OfflineIndicator } from './lib/components/OfflineIndicator.js';
import { Button } from './lib/components/ui/Button.js';
import { Toaster } from './lib/components/ui/Toast.js';
import { QuickActionsSheet } from './lib/components/ui/QuickActionsSheet.js';
import { HomePage } from './pages/HomePage.js';
import { NotesPage } from './pages/NotesPage.js';
import { OfflineLabPage } from './pages/OfflineLabPage.js';
import { LoginPage } from './pages/LoginPage.js';
import { SettingsPage } from './pages/SettingsPage.js';

/** @type {Array<{ href: string; label: string; icon: import('./lib/components/Icon.js').IconName }>} */
const TAB_ITEMS = [
  { href: '/', label: 'Overview', icon: 'home' },
  { href: '/notes', label: 'Offline Notes', icon: 'notes' },
  { href: '/offline-lab', label: 'PWA Lab', icon: 'lab' },
  { href: '/settings', label: 'Settings', icon: 'settings' },
];

const TAB_SLIDER_POSITIONS = [
  'translate-x-0',
  'translate-x-full',
  'translate-x-[200%]',
  'translate-x-[300%]',
];

/**
 * @param {string} pathname
 * @param {string} appName
 */
function getTopBarTitle(pathname, appName) {
  switch (pathname) {
    case '/notes':
      return 'Offline Notes';
    case '/offline-lab':
      return 'PWA Lab';
    case '/settings':
      return 'Settings';
    case '/login':
      return 'Sign In';
    default:
      return appName;
  }
}

export function App() {
  const route = useRoute();
  const cfg = useStore(configCtrl);
  const pwa = useStore(pwaService);

  const [quickActionsOpen, setQuickActionsOpen] = useState(false);

  useEffect(() => {
    router.init();
    themeCtrl.apply();
    pwaService.init();
    notesCtrl.init();
    void configCtrl.load();
    void authCtrl.checkAuth();
    void notesCtrl.loadNotes();
    const cleanupLiquidGlass = initLiquidGlass();

    return () => {
      cleanupLiquidGlass();
      pwaService.destroy();
    };
  }, []);

  // Close Quick Actions sheet when navigating between routes
  useEffect(() => {
    setQuickActionsOpen(false);
  }, [route.pathname]);

  const isSubView = route.pathname === '/login';
  const topTitle = getTopBarTitle(route.pathname, cfg.config.appName);
  const activeTabIndex = TAB_ITEMS.findIndex((item) => item.href === route.pathname);

  /** @returns {unknown} */
  function renderPage() {
    switch (route.pathname) {
      case '/notes':
        return html`<${NotesPage} />`;
      case '/offline-lab':
        return html`<${OfflineLabPage} />`;
      case '/login':
        return html`<${LoginPage} />`;
      case '/settings':
        return html`<${SettingsPage} />`;
      default:
        return html`<${HomePage} />`;
    }
  }

  return html`
    <div className="relative min-h-[100dvh] flex flex-col bg-[var(--bg-primary)] text-[var(--text-primary)]">
      <!-- Ambient GPU-composited optical backdrop refracted through 3D liquid glass -->
      <div className="liquid-backdrop" aria-hidden="true">
        <div className="liquid-orb liquid-orb-1"></div>
        <div className="liquid-orb liquid-orb-2"></div>
        <div className="liquid-orb liquid-orb-3"></div>
      </div>

      <!-- Compact 3D Liquid Glass Top App Bar (48px height, <= 15% aggregate chrome with 56px dock) -->
      <header className="glass-bar sticky top-0 z-20 h-12 border-b border-[var(--border-subtle)]">
        <div className="max-w-5xl mx-auto h-full px-3 sm:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            ${isSubView
              ? html`
                  <button
                    type="button"
                    onClick=${() => router.navigate('/')}
                    aria-label="Back to Overview"
                    className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] -ml-2 rounded-2xl text-[var(--text-primary)] active:scale-[0.94] active:bg-[var(--bg-subtle)] hover:bg-[var(--bg-subtle)] cursor-pointer shrink-0 transition-[background-color,transform] duration-150"
                  >
                    <${Icon} name="arrow-left" size=${20} />
                  </button>
                `
              : html`
                  <${Link}
                    href="/"
                    aria-label="Home"
                    className="glass-btn-primary inline-flex items-center justify-center w-8 h-8 rounded-xl shrink-0 hover:no-underline active:scale-[0.94] transition-transform duration-150"
                  >
                    <${Icon} name="react-mark" size=${18} />
                  </${Link}>
                `}
            <span className="font-display font-bold text-base tracking-tight text-[var(--text-primary)] truncate">
              ${topTitle}
            </span>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <span
              className=${`inline-flex items-center gap-1.5 px-2 text-xs font-semibold whitespace-nowrap ${
                pwa.isOnline ? 'text-[var(--color-success)]' : 'text-[var(--color-warning)]'
              }`}
              data-testid="network-status"
            >
              <${Icon} name=${pwa.isOnline ? 'wifi' : 'wifi-off'} size=${15} />
              <span>${pwa.isOnline ? 'Online' : 'Offline'}</span>
            </span>

            <${PWAInstallButton} />

            <button
              type="button"
              onClick=${() => setQuickActionsOpen(true)}
              aria-label="Quick actions"
              data-testid="quick-actions-btn"
              className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] -mr-1 rounded-2xl text-[var(--text-primary)] active:scale-[0.94] active:bg-[var(--bg-subtle)] hover:bg-[var(--bg-subtle)] cursor-pointer shrink-0 transition-[background-color,transform] duration-150"
            >
              <${Icon} name="more-horizontal" size=${20} />
            </button>
          </div>
        </div>
      </header>

      <div className="relative z-10">
        <${OfflineIndicator} />

        ${pwa.updateAvailable &&
        html`
          <div
            className="glass-bar border-b border-[var(--border-subtle)] px-4 sm:px-6 py-3"
            role="status"
          >
            <div className="max-w-5xl mx-auto flex flex-wrap items-center justify-between gap-3 text-sm">
              <span className="font-semibold text-[var(--text-primary)]">
                A new version of the app is ready.
              </span>
              <${Button} variant="primary" size="md" onClick=${() => pwaService.applyUpdate()}>
                Refresh Now
              </${Button}>
            </div>
          </div>
        `}
      </div>

      <!-- Main Responsive Content Viewport with GPU-composited route transitions -->
      <main className="relative z-10 flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 pt-5 pb-24">
        <div key=${route.pathname} className="animate-page-enter">
          ${renderPage()}
        </div>
      </main>

      <!-- Fixed 3D Liquid Glass Bottom Tab Dock (56px height + iOS safe-area inset) -->
      <nav
        aria-label="Primary Navigation"
        data-testid="bottom-tab-bar"
        className="glass-dock fixed bottom-0 left-0 right-0 z-30 border-t border-[var(--border-subtle)] pb-safe"
      >
        <div className="relative max-w-2xl mx-auto grid grid-cols-4 h-14 px-1.5">
          <!-- Smooth GPU-sliding liquid glass lens behind active tab -->
          ${activeTabIndex >= 0 &&
          html`
            <div
              aria-hidden="true"
              className=${`pointer-events-none absolute inset-y-1 left-1.5 w-[calc((100%-0.75rem)/4)] p-0.5 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                TAB_SLIDER_POSITIONS[activeTabIndex] || 'translate-x-0'
              }`}
            >
              <div className="glass-lens w-full h-full rounded-2xl"></div>
            </div>
          `}

          ${TAB_ITEMS.map((item) => {
            const active = route.pathname === item.href;
            return html`
              <${Link}
                key=${item.href}
                href=${item.href}
                aria-current=${active ? 'page' : undefined}
                className=${`relative z-10 flex flex-col items-center justify-center gap-0.5 min-h-[48px] px-1 select-none transition-[color,transform] duration-200 active:scale-[0.94] hover:no-underline ${
                  active
                    ? 'text-[var(--color-primary)] font-semibold'
                    : 'text-[var(--text-muted)] font-medium hover:text-[var(--text-primary)]'
                }`}
              >
                <${Icon} name=${item.icon} size=${20} />
                <span className="text-[11px] leading-tight truncate max-w-full">
                  ${item.label}
                </span>
              </${Link}>
            `;
          })}
        </div>
      </nav>

      <${QuickActionsSheet}
        open=${quickActionsOpen}
        onClose=${() => setQuickActionsOpen(false)}
      />
      <${Toaster} />
    </div>
  `;
}
