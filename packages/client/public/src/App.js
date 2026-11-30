// @ts-check
import { useEffect } from 'react';
import { html } from './lib/html.js';
import { useStore } from './lib/store.js';
import { Link, router, useRoute } from './lib/router.js';
import { configCtrl } from './lib/controllers/ConfigCtrl.js';
import { authCtrl } from './lib/controllers/AuthCtrl.js';
import { themeCtrl } from './lib/controllers/ThemeCtrl.js';
import { notesCtrl } from './lib/controllers/NotesCtrl.js';
import { errorCtrl } from './lib/controllers/ErrorCtrl.js';
import { pwaService } from './lib/services/pwa.js';
import { Icon } from './lib/components/Icon.js';
import { PWAInstallButton } from './lib/components/PWAInstallButton.js';
import { OfflineIndicator } from './lib/components/OfflineIndicator.js';
import { HomePage } from './pages/HomePage.js';
import { NotesPage } from './pages/NotesPage.js';
import { OfflineLabPage } from './pages/OfflineLabPage.js';
import { LoginPage } from './pages/LoginPage.js';
import { SettingsPage } from './pages/SettingsPage.js';

const NAV_ITEMS = [
  { href: '/', label: 'Home' },
  { href: '/notes', label: 'Offline Notes' },
  { href: '/offline-lab', label: 'PWA Lab' },
  { href: '/settings', label: 'Settings' },
];

export function App() {
  const route = useRoute();
  const cfg = useStore(configCtrl);
  const auth = useStore(authCtrl);
  const theme = useStore(themeCtrl);
  const errors = useStore(errorCtrl);
  const pwa = useStore(pwaService);

  useEffect(() => {
    router.init();
    themeCtrl.apply();
    pwaService.init();
    notesCtrl.init();
    void configCtrl.load();
    void authCtrl.checkAuth();

    return () => {
      pwaService.destroy();
    };
  }, []);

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
    <div className="min-h-[100dvh] flex flex-col">
      <header className="sticky top-0 z-20 bg-[var(--bg-surface)] border-b border-[var(--border-color)]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          <${Link}
            href="/"
            className="font-display text-lg font-bold tracking-tight text-[var(--text-primary)] whitespace-nowrap shrink-0 hover:no-underline"
          >
            ${cfg.config.appName}
          </${Link}>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium" aria-label="Main Navigation">
            ${NAV_ITEMS.map((item) => {
              const active = route.pathname === item.href;
              return html`
                <${Link}
                  key=${item.href}
                  href=${item.href}
                  className=${`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors hover:no-underline ${
                    active
                      ? 'border-[var(--color-primary)] text-[var(--text-primary)]'
                      : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  ${item.label}
                </${Link}>
              `;
            })}
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <span
              className=${`inline-flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap shrink-0 ${
                pwa.isOnline ? 'text-[var(--color-success)]' : 'text-[var(--color-warning)]'
              }`}
              data-testid="network-status"
            >
              <${Icon} name=${pwa.isOnline ? 'wifi' : 'wifi-off'} size=${14} />
              <span>${pwa.isOnline ? 'Online' : 'Offline'}</span>
            </span>

            <${PWAInstallButton} />

            <button
              type="button"
              className="btn px-2.5"
              aria-label="Toggle theme"
              onClick=${() => themeCtrl.toggle()}
              data-testid="theme-toggle-btn"
            >
              <${Icon} name=${theme === 'light' ? 'moon' : 'sun'} size=${16} />
            </button>

            ${auth.isAuthenticated
              ? html`
                  <button
                    type="button"
                    className="btn"
                    onClick=${() => void authCtrl.logout()}
                    title="Sign out"
                  >
                    <${Icon} name="logout" size=${15} />
                    <span>Sign out</span>
                  </button>
                `
              : html`
                  <${Link} href="/login" className="btn btn-primary">
                    <${Icon} name="login" size=${15} />
                    <span>Sign in</span>
                  </${Link}>
                `}
          </div>
        </div>

        <nav
          className="md:hidden border-t border-[var(--border-color)] px-4 py-2 flex items-center gap-4 overflow-x-auto text-xs font-medium"
          aria-label="Mobile Navigation"
        >
          ${NAV_ITEMS.map((item) => {
            const active = route.pathname === item.href;
            return html`
              <${Link}
                key=${item.href}
                href=${item.href}
                className=${`whitespace-nowrap shrink-0 py-1 ${
                  active ? 'text-[var(--color-primary)] font-semibold' : 'text-[var(--text-muted)]'
                }`}
              >
                ${item.label}
              </${Link}>
            `;
          })}
        </nav>
      </header>

      <${OfflineIndicator} />

      ${pwa.updateAvailable &&
      html`
        <div
          className="bg-[var(--color-primary-soft)] border-b border-[var(--border-color)] px-4 py-2.5 flex items-center justify-center gap-4 text-sm font-medium"
          role="status"
        >
          <span>A new version of the app is ready.</span>
          <button type="button" className="btn btn-primary" onClick=${() => pwaService.applyUpdate()}>
            Refresh Now
          </button>
        </div>
      `}

      ${errors.length > 0 &&
      html`
        <div className="max-w-6xl w-full mx-auto px-4 sm:px-6 pt-4 space-y-2" role="alert">
          ${errors.map(
            (err) => html`
              <div
                key=${err.id}
                className="surface-card px-4 py-2.5 border-[var(--color-danger)] flex items-center justify-between gap-4 text-sm"
              >
                <span>${err.message}</span>
                <button type="button" className="btn" onClick=${() => errorCtrl.dismiss(err.id)}>
                  Dismiss
                </button>
              </div>
            `
          )}
        </div>
      `}

      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-8">
        ${renderPage()}
      </main>
    </div>
  `;
}
