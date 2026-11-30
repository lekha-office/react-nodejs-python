// @ts-check
import { useEffect, useState } from 'react';
import { html } from './lib/html.js';
import { useStore } from './lib/store.js';
import { Link, router, useRoute } from './lib/router.js';
import { configCtrl } from './lib/controllers/ConfigCtrl.js';
import { authCtrl } from './lib/controllers/AuthCtrl.js';
import { themeCtrl } from './lib/controllers/ThemeCtrl.js';
import { notesCtrl } from './lib/controllers/NotesCtrl.js';
import { toastCtrl } from './lib/controllers/ToastCtrl.js';
import { pwaService } from './lib/services/pwa.js';
import { Icon } from './lib/components/Icon.js';
import { PWAInstallButton } from './lib/components/PWAInstallButton.js';
import { OfflineIndicator } from './lib/components/OfflineIndicator.js';
import { Button } from './lib/components/ui/Button.js';
import { Toaster } from './lib/components/ui/Toast.js';
import { CommandPalette } from './lib/components/ui/CommandPalette.js';
import { HomePage } from './pages/HomePage.js';
import { NotesPage } from './pages/NotesPage.js';
import { OfflineLabPage } from './pages/OfflineLabPage.js';
import { LoginPage } from './pages/LoginPage.js';
import { SettingsPage } from './pages/SettingsPage.js';

/** @type {Array<{ href: string; label: string; icon: import('./lib/components/Icon.js').IconName; section: string }>} */
const NAV_ITEMS = [
  { href: '/', label: 'Overview', icon: 'home', section: 'Workspace' },
  { href: '/notes', label: 'Offline Notes', icon: 'notes', section: 'Workspace' },
  { href: '/offline-lab', label: 'PWA Lab', icon: 'lab', section: 'Diagnostics' },
  { href: '/settings', label: 'Settings', icon: 'settings', section: 'System' },
];

/** @param {string} pathname */
function getRouteMeta(pathname) {
  switch (pathname) {
    case '/notes':
      return { section: 'Workspace', title: 'Offline Notes' };
    case '/offline-lab':
      return { section: 'Diagnostics', title: 'PWA Lab' };
    case '/settings':
      return { section: 'System', title: 'Settings' };
    case '/login':
      return { section: 'Account', title: 'Sign In' };
    default:
      return { section: 'Workspace', title: 'Overview' };
  }
}

/** @param {string | undefined} name */
function getInitials(name) {
  if (!name) return 'G';
  const parts = name.trim().split(/\s+/);
  return parts
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');
}

export function App() {
  const route = useRoute();
  const cfg = useStore(configCtrl);
  const auth = useStore(authCtrl);
  const theme = useStore(themeCtrl);
  const notesState = useStore(notesCtrl);
  const pwa = useStore(pwaService);

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);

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

  // Global Cmd+K / Ctrl+K shortcut for Command Palette
  useEffect(() => {
    /** @param {KeyboardEvent} e */
    const onKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((open) => !open);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Close mobile drawer on route navigation
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [route.pathname]);

  const routeMeta = getRouteMeta(route.pathname);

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

  /** @param {boolean} compact */
  function renderSidebarContent(compact) {
    return html`
      <div className="flex flex-col h-full">
        <div
          className=${`h-14 flex items-center border-b border-[var(--border-color)] ${
            compact ? 'justify-center px-2' : 'justify-between px-4'
          }`}
        >
          <${Link}
            href="/"
            className="inline-flex items-center gap-2.5 text-[var(--text-primary)] font-display font-semibold text-sm tracking-tight whitespace-nowrap shrink-0 hover:no-underline"
          >
            <span className="inline-flex items-center justify-center w-7 h-7 rounded-md bg-[var(--action-primary)] text-[var(--action-primary-contrast)] shrink-0">
              <${Icon} name="react-mark" size=${16} />
            </span>
            ${!compact && html`<span className="truncate max-w-[160px]">${cfg.config.appName}</span>`}
          </${Link}>
        </div>

        <nav
          className="flex-1 overflow-y-auto px-3 py-4 space-y-1"
          aria-label="Workspace Navigation"
        >
          ${NAV_ITEMS.map((item) => {
            const active = route.pathname === item.href;
            const showCount = item.href === '/notes' && notesState.notes.length > 0;
            return html`
              <${Link}
                key=${item.href}
                href=${item.href}
                title=${compact ? item.label : undefined}
                className=${`group flex items-center justify-between gap-2.5 min-h-[38px] rounded-md px-2.5 text-sm font-medium whitespace-nowrap transition-colors duration-150 hover:no-underline ${
                  compact ? 'justify-center px-0' : ''
                } ${
                  active
                    ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-[var(--shadow-sm)] border border-[var(--border-color)]'
                    : 'text-[var(--text-secondary)] border border-transparent hover:bg-[var(--bg-hover)]/70 hover:text-[var(--text-primary)]'
                }`}
              >
                <span className="inline-flex items-center gap-2.5 min-w-0">
                  <${Icon}
                    name=${item.icon}
                    size=${16}
                    className=${active
                      ? 'text-[var(--color-primary)] shrink-0'
                      : 'text-[var(--text-muted)] group-hover:text-[var(--text-primary)] shrink-0'}
                  />
                  ${!compact && html`<span className="truncate">${item.label}</span>`}
                </span>
                ${!compact &&
                showCount &&
                html`
                  <span className="font-mono text-xs text-[var(--text-muted)] tabular-nums">
                    ${notesState.notes.length}
                  </span>
                `}
              </${Link}>
            `;
          })}
        </nav>

        <div className="p-3 border-t border-[var(--border-color)] space-y-2">
          <div
            className=${`flex items-center ${
              compact ? 'justify-center' : 'justify-between px-2'
            } py-1.5 text-xs font-medium`}
          >
            <span
              className=${`inline-flex items-center gap-2 whitespace-nowrap ${
                pwa.isOnline ? 'text-[var(--color-success)]' : 'text-[var(--color-warning)]'
              }`}
              data-testid="network-status"
            >
              <${Icon} name=${pwa.isOnline ? 'wifi' : 'wifi-off'} size=${14} />
              ${!compact && html`<span>${pwa.isOnline ? 'Online' : 'Offline'}</span>`}
            </span>

            ${!compact &&
            html`
              <button
                type="button"
                onClick=${() => {
                  themeCtrl.toggle();
                  toastCtrl.info(theme === 'light' ? 'Dark mode enabled' : 'Light mode enabled');
                }}
                aria-label="Toggle theme"
                title=${theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
                data-testid="theme-toggle-btn"
                className="inline-flex items-center justify-center w-8 h-8 rounded-md text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]/70 cursor-pointer transition-colors"
              >
                <${Icon} name=${theme === 'light' ? 'moon' : 'sun'} size=${15} />
              </button>
            `}
          </div>

          ${compact &&
          html`
            <div className="flex justify-center">
              <button
                type="button"
                onClick=${() => themeCtrl.toggle()}
                aria-label="Toggle theme"
                data-testid="theme-toggle-btn"
                className="inline-flex items-center justify-center w-9 h-9 rounded-md text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]/70 cursor-pointer transition-colors"
              >
                <${Icon} name=${theme === 'light' ? 'moon' : 'sun'} size=${15} />
              </button>
            </div>
          `}

          <div
            className=${`flex items-center ${
              compact ? 'justify-center' : 'justify-between gap-2 px-2'
            } pt-2 border-t border-[var(--border-color)]`}
          >
            ${auth.isAuthenticated && auth.user
              ? html`
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="inline-flex items-center justify-center w-8 h-8 rounded-md bg-[var(--color-primary-soft)] text-[var(--color-primary)] font-display text-xs font-semibold shrink-0">
                      ${getInitials(auth.user.displayName || auth.user.email)}
                    </span>
                    ${!compact &&
                    html`
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-[var(--text-primary)] truncate">
                          ${auth.user.displayName}
                        </p>
                        <p className="text-[11px] text-[var(--text-muted)] truncate">
                          ${auth.user.email}
                        </p>
                      </div>
                    `}
                  </div>
                  ${!compact &&
                  html`
                    <button
                      type="button"
                      onClick=${async () => {
                        await authCtrl.logout();
                        toastCtrl.info('Signed out');
                      }}
                      title="Sign out"
                      aria-label="Sign out"
                      className="inline-flex items-center justify-center w-8 h-8 rounded-md text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]/70 cursor-pointer shrink-0 transition-colors"
                    >
                      <${Icon} name="logout" size=${15} />
                    </button>
                  `}
                `
              : html`
                  <${Link}
                    href="/login"
                    className=${`inline-flex items-center justify-center gap-2 rounded-md border border-[var(--border-color)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:bg-[var(--bg-hover)]/60 text-xs font-medium min-h-[36px] whitespace-nowrap transition-colors hover:no-underline ${
                      compact ? 'w-9 px-0' : 'w-full px-3'
                    }`}
                  >
                    <${Icon} name="login" size=${14} />
                    ${!compact && html`<span>Sign in</span>`}
                  </${Link}>
                `}
          </div>
        </div>
      </div>
    `;
  }

  return html`
    <div className="min-h-[100dvh] flex bg-[var(--bg-primary)] text-[var(--text-primary)]">
      <!-- Desktop Workspace Sidebar -->
      <aside
        className=${`hidden md:flex flex-col shrink-0 bg-[var(--bg-sidebar)] border-r border-[var(--border-color)] sticky top-0 h-[100dvh] transition-[width] duration-200 ${
          sidebarCollapsed ? 'w-[72px]' : 'w-[248px]'
        }`}
        aria-label="Sidebar"
      >
        ${renderSidebarContent(sidebarCollapsed)}
      </aside>

      <!-- Mobile Drawer Overlay -->
      ${mobileMenuOpen &&
      html`
        <div
          className="fixed inset-0 z-40 md:hidden bg-[var(--overlay-scrim)] backdrop-blur-[2px] animate-fade-in"
          onClick=${(/** @type {MouseEvent} */ e) => {
            if (e.target === e.currentTarget) setMobileMenuOpen(false);
          }}
        >
          <aside
            className="w-[264px] max-w-[82vw] h-full bg-[var(--bg-sidebar)] border-r border-[var(--border-color)] shadow-[var(--shadow-popover)]"
            aria-label="Mobile Navigation Drawer"
          >
            ${renderSidebarContent(false)}
          </aside>
        </div>
      `}

      <!-- Main Workspace Viewport -->
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-20 h-14 bg-[var(--bg-surface)]/95 backdrop-blur-sm border-b border-[var(--border-color)] px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick=${() => setMobileMenuOpen((v) => !v)}
              aria-label="Open navigation menu"
              className="md:hidden inline-flex items-center justify-center w-9 h-9 rounded-md text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] cursor-pointer shrink-0"
            >
              <${Icon} name="menu" size=${18} />
            </button>

            <button
              type="button"
              onClick=${() => setSidebarCollapsed((v) => !v)}
              aria-label=${sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              data-testid="sidebar-toggle-btn"
              className="hidden md:inline-flex items-center justify-center w-8 h-8 rounded-md text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer shrink-0 transition-colors"
            >
              <${Icon} name="panel-left" size=${16} />
            </button>

            <div className="h-4 w-px bg-[var(--border-color)] hidden md:block" aria-hidden="true"></div>

            <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-sm min-w-0">
              <span className="text-[var(--text-muted)] hidden sm:inline whitespace-nowrap">
                ${routeMeta.section}
              </span>
              <${Icon} name="chevron-right" size=${14} className="text-[var(--text-muted)] hidden sm:inline shrink-0" />
              <span className="font-medium text-[var(--text-primary)] truncate">
                ${routeMeta.title}
              </span>
            </nav>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick=${() => setPaletteOpen(true)}
              data-testid="command-palette-trigger"
              className="inline-flex items-center gap-2.5 min-h-[36px] px-3 rounded-md border border-[var(--border-color)] bg-[var(--bg-primary)] hover:bg-[var(--bg-subtle)] text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)] whitespace-nowrap shrink-0 cursor-pointer transition-colors"
            >
              <${Icon} name="search" size=${14} />
              <span className="hidden sm:inline">Search commands...</span>
              <span className="hidden sm:inline-flex items-center gap-0.5 ml-2">
                <kbd className="kbd-key">⌘</kbd>
                <kbd className="kbd-key">K</kbd>
              </span>
            </button>

            <${PWAInstallButton} />

            ${route.pathname !== '/notes' &&
            html`
              <${Button}
                variant="primary"
                size="sm"
                onClick=${() => router.navigate('/notes')}
              >
                <${Icon} name="plus" size=${14} />
                <span className="hidden sm:inline">New Note</span>
              </${Button}>
            `}
          </div>
        </header>

        <${OfflineIndicator} />

        ${pwa.updateAvailable &&
        html`
          <div
            className="bg-[var(--color-primary-soft)] border-b border-[var(--border-color)] px-4 sm:px-6 py-2.5 flex items-center justify-between gap-4 text-sm"
            role="status"
          >
            <span className="font-medium text-[var(--text-primary)]">
              A new version of the application is available.
            </span>
            <${Button} variant="primary" size="sm" onClick=${() => pwaService.applyUpdate()}>
              Refresh Now
            </${Button}>
          </div>
        `}

        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-8 py-8">
          ${renderPage()}
        </main>
      </div>

      <${CommandPalette} open=${paletteOpen} onClose=${() => setPaletteOpen(false)} />
      <${Toaster} />
    </div>
  `;
}
