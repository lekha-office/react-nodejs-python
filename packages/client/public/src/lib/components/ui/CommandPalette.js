// @ts-check
import { useEffect, useMemo, useState } from 'react';
import { html } from '../../html.js';
import { router } from '../../router.js';
import { themeCtrl } from '../../controllers/ThemeCtrl.js';
import { notesCtrl } from '../../controllers/NotesCtrl.js';
import { configCtrl } from '../../controllers/ConfigCtrl.js';
import { authCtrl } from '../../controllers/AuthCtrl.js';
import { toastCtrl } from '../../controllers/ToastCtrl.js';
import { useStore } from '../../store.js';
import { Icon } from '../Icon.js';

/**
 * @typedef {{
 *   id: string;
 *   group: string;
 *   label: string;
 *   shortcut?: string;
 *   icon: import('../Icon.js').IconName;
 *   run: () => void;
 * }} CommandAction
 */

/**
 * cmdk-style keyboard-accessible Command Palette (Cmd+K / Ctrl+K).
 * @param {{ open: boolean; onClose: () => void }} props
 */
export function CommandPalette({ open, onClose }) {
  const theme = useStore(themeCtrl);
  const auth = useStore(authCtrl);
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);

  /** @type {CommandAction[]} */
  const actions = useMemo(() => {
    /** @type {CommandAction[]} */
    const list = [
      {
        id: 'nav-home',
        group: 'Navigation',
        label: 'Go to Overview',
        shortcut: 'G H',
        icon: 'home',
        run: () => router.navigate('/'),
      },
      {
        id: 'nav-notes',
        group: 'Navigation',
        label: 'Go to Offline Notes',
        shortcut: 'G N',
        icon: 'notes',
        run: () => router.navigate('/notes'),
      },
      {
        id: 'nav-lab',
        group: 'Navigation',
        label: 'Go to PWA & Diagnostics Lab',
        shortcut: 'G L',
        icon: 'lab',
        run: () => router.navigate('/offline-lab'),
      },
      {
        id: 'nav-settings',
        group: 'Navigation',
        label: 'Go to Settings',
        shortcut: 'G S',
        icon: 'settings',
        run: () => router.navigate('/settings'),
      },
      {
        id: 'action-theme',
        group: 'Actions',
        label: theme === 'light' ? 'Switch to Dark Mode' : 'Switch to Light Mode',
        icon: theme === 'light' ? 'moon' : 'sun',
        run: () => {
          themeCtrl.toggle();
          toastCtrl.info(theme === 'light' ? 'Dark mode enabled' : 'Light mode enabled');
        },
      },
      {
        id: 'action-sync',
        group: 'Actions',
        label: 'Flush Offline Sync Queue',
        icon: 'sync',
        run: () => {
          void notesCtrl.flushSyncQueue();
          toastCtrl.info('Sync check triggered');
        },
      },
      {
        id: 'action-reload-config',
        group: 'Actions',
        label: 'Reload Server Config (/app-config)',
        icon: 'database',
        run: () => {
          void configCtrl.load(true);
          toastCtrl.success('Runtime configuration reloaded');
        },
      },
    ];

    if (auth.isAuthenticated) {
      list.push({
        id: 'auth-logout',
        group: 'Account',
        label: 'Sign out of current session',
        icon: 'logout',
        run: () => {
          void authCtrl.logout();
          toastCtrl.info('Signed out');
        },
      });
    } else {
      list.push({
        id: 'auth-login',
        group: 'Account',
        label: 'Sign in or register account',
        icon: 'login',
        run: () => router.navigate('/login'),
      });
    }

    return list;
  }, [theme, auth.isAuthenticated]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return actions;
    return actions.filter(
      (a) => a.label.toLowerCase().includes(q) || a.group.toLowerCase().includes(q)
    );
  }, [actions, query]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query, open]);

  useEffect(() => {
    if (!open) {
      setQuery('');
      return;
    }
    /** @param {KeyboardEvent} e */
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex((i) => (filtered.length > 0 ? (i + 1) % filtered.length : 0));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex((i) =>
          filtered.length > 0 ? (i - 1 + filtered.length) % filtered.length : 0
        );
      } else if (e.key === 'Enter' && filtered[selectedIndex]) {
        e.preventDefault();
        const cmd = filtered[selectedIndex];
        onClose();
        cmd.run();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, filtered, selectedIndex, onClose]);

  if (!open) return null;

  return html`
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-[14vh] px-4 bg-[var(--overlay-scrim)] backdrop-blur-[2px] animate-fade-in"
      onClick=${(/** @type {MouseEvent} */ e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label="Command palette"
      data-testid="command-palette"
    >
      <div className="w-full max-w-lg rounded-xl border border-[var(--border-color)] bg-[var(--bg-surface)] shadow-[var(--shadow-popover)] overflow-hidden animate-dialog-in">
        <div className="flex items-center gap-3 px-4 h-12 border-b border-[var(--border-color)]">
          <${Icon} name="search" size=${16} className="text-[var(--text-muted)] shrink-0" />
          <input
            type="text"
            value=${query}
            onInput=${(/** @type {InputEvent} */ e) =>
              setQuery(/** @type {HTMLInputElement} */ (e.target).value)}
            placeholder="Type a command or search routes..."
            autoFocus=${true}
            autoComplete="off"
            data-form-type="other"
            spellCheck=${false}
            aria-label="Search commands"
            data-testid="command-palette-input"
            className="w-full bg-transparent text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
          />
          <kbd className="kbd-key shrink-0">ESC</kbd>
        </div>

        <div className="max-h-80 overflow-y-auto p-2" role="listbox">
          ${filtered.length === 0
            ? html`
                <p className="py-8 text-center text-sm text-[var(--text-muted)]">
                  No commands match "${query}".
                </p>
              `
            : filtered.map((action, idx) => {
                const active = idx === selectedIndex;
                return html`
                  <button
                    key=${action.id}
                    type="button"
                    role="option"
                    aria-selected=${active}
                    onMouseEnter=${() => setSelectedIndex(idx)}
                    onClick=${() => {
                      onClose();
                      action.run();
                    }}
                    className=${`w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-lg text-left text-sm cursor-pointer transition-colors ${
                      active
                        ? 'bg-[var(--bg-subtle)] text-[var(--text-primary)]'
                        : 'text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]/60'
                    }`}
                  >
                    <span className="flex items-center gap-3 min-w-0">
                      <${Icon}
                        name=${action.icon}
                        size=${16}
                        className=${active ? 'text-[var(--color-primary)] shrink-0' : 'text-[var(--text-muted)] shrink-0'}
                      />
                      <span className="truncate font-medium">${action.label}</span>
                    </span>
                    <span className="text-xs text-[var(--text-muted)] whitespace-nowrap shrink-0">
                      ${action.group}
                    </span>
                  </button>
                `;
              })}
        </div>

        <div className="px-4 py-2 border-t border-[var(--border-color)] bg-[var(--bg-subtle)]/50 flex items-center justify-between text-xs text-[var(--text-muted)]">
          <span>Use arrow keys to navigate</span>
          <span className="flex items-center gap-1.5">
            <kbd className="kbd-key">↵</kbd>
            <span>to run</span>
          </span>
        </div>
      </div>
    </div>
  `;
}
