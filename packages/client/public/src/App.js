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

    return () => {
      pwaService.destroy();
    };
  }, []);

  // Close Quick Actions sheet when navigating between routes
  useEffect(() => {
    setQuickActionsOpen(false);
  }, [route.pathname]);

  const isSubView = route.pathname === '/login';
  const topTitle = getTopBarTitle(route.pathname, cfg.config.appName);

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
    <div className="relative min-h-[100dvh] flex flex-col text-[var(--text-primary)]">
      <!-- Atmospheric GPU-composited light field refracted behind Liquid Glass surfaces -->
      <div className="liquid-ambient-canvas" aria-hidden="true">
        <div className="liquid-orb liquid-orb-1"></div>
        <div className="liquid-orb liquid-orb-2"></div>
        <div className="liquid-orb liquid-orb-3"></div>
      </div>

      <!-- Compact Liquid Glass Sticky Top App Bar (48px height, <= 15% aggregate chrome with 56px bottom bar) -->
      <header className="sticky top-0 z-20 h-12 glass-chrome-top">
        <div className="max-w-5xl mx-auto h-full px-3 sm:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            ${isSubView
              ? html`
                  <button
                    type="button"
                    onClick=${() => router.navigate('/')}
                    aria-label="Back to Overview"
                    className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] -ml-2 rounded-xl text-[var(--text-primary)] active:scale-[0.94] active:bg-[var(--bg-hover)] hover:bg-[var(--bg-hover)] cursor-pointer shrink-0 transition-[background-color,transform] duration-150"
                  >
                    <${Icon} name="arrow-left" size=${20} />
                  </button>
                `
              : html`
                  <${Link}
                    href="/"
                    aria-label="Home"
                    className="inline-flex items-center justify-center w-8 h-8 rounded-xl glass-btn glass-btn-primary shrink-0 hover:no-underline"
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
              className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] -mr-1 rounded-xl text-[var(--text-primary)] active:scale-[0.94] active:bg-[var(--bg-hover)] hover:bg-[var(--bg-hover)] cursor-pointer shrink-0 transition-[background-color,transform] duration-150"
            >
              <${Icon} name="more-horizontal" size=${20} />
            </button>
          </div>
        </div>
      </header>

      <div className="relative z-10">
        <${OfflineIndicator} />
      </div>

      ${pwa.updateAvailable &&
      html`
        <div
          className="relative z-10 bg-[var(--color-primary-soft)] backdrop-blur-md border-b border-[var(--border-color)] px-4 sm:px-6 py-3"
          role="status"
          data-message-type="notification"
          data-testid="pwa-update-banner"
        >
          <div className="max-w-5xl mx-auto flex flex-wrap items-center justify-between gap-3 text-sm">
            <span className="font-semibold text-[var(--text-primary)]">
              A new version of the app is ready.
            </span>
            <${Button}
              variant="primary"
              size="md"
              data-testid="pwa-apply-update-btn"
              onClick=${() => pwaService.applyUpdate()}
            >
              Refresh Now
            </${Button}>
          </div>
        </div>
      `}

      <!-- Main Responsive Content Viewport with smooth GPU route entrance -->
      <main className="relative z-10 flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 pt-5 pb-24">
        <div key=${route.pathname} className="animate-page-enter">
          ${renderPage()}
        </div>
      </main>

      <!-- Fixed Thumb-Zone 3D Liquid Glass Bottom Tab Bar (56px height + iOS safe-area inset) -->
      <nav
        aria-label="Primary Navigation"
        data-testid="bottom-tab-bar"
        className="fixed bottom-0 left-0 right-0 z-30 glass-chrome-bottom pb-safe"
      >
        <div className="max-w-2xl mx-auto grid grid-cols-4 h-14 px-1.5 py-1 gap-1">
          ${TAB_ITEMS.map((item) => {
            const active = route.pathname === item.href;
            return html`
              <${Link}
                key=${item.href}
                href=${item.href}
                aria-current=${active ? 'page' : undefined}
                className=${`flex flex-col items-center justify-center gap-0.5 min-h-[46px] rounded-2xl px-1 select-none transition-[color,background-color,box-shadow,transform] duration-180 active:scale-[0.94] hover:no-underline ${
                  active
                    ? 'glass-tab-active text-[var(--color-primary)] font-semibold'
                    : 'text-[var(--text-muted)] font-medium hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]'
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
