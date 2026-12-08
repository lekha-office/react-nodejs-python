// @ts-check
import { html } from '../../html.js';
import { router } from '../../router.js';
import { THEME_STYLE_OPTIONS, themeCtrl } from '../../controllers/ThemeCtrl.js';
import { notesCtrl } from '../../controllers/NotesCtrl.js';
import { configCtrl } from '../../controllers/ConfigCtrl.js';
import { authCtrl } from '../../controllers/AuthCtrl.js';
import { toastCtrl } from '../../controllers/ToastCtrl.js';
import { useStore } from '../../store.js';
import { Icon } from '../Icon.js';
import { BottomSheet } from './BottomSheet.js';
import { TouchRow } from './TouchRow.js';
import { Switch } from './Switch.js';

/**
 * Touch-native Quick Actions Bottom Sheet replacing desktop keyboard command palettes.
 * Every action is a generous thumb-friendly tap target.
 * @param {{ open: boolean; onClose: () => void }} props
 */
export function QuickActionsSheet({ open, onClose }) {
  const theme = useStore(themeCtrl);
  const activeStyle = useStore(themeCtrl.styleStore);
  const auth = useStore(authCtrl);
  const notesState = useStore(notesCtrl);

  const activeStyleOption =
    THEME_STYLE_OPTIONS.find((opt) => opt.id === activeStyle) || THEME_STYLE_OPTIONS[0];

  /** @param {() => void} fn */
  function runAndClose(fn) {
    onClose();
    fn();
  }

  return html`
    <${BottomSheet}
      open=${open}
      onClose=${onClose}
      title="Quick Actions"
      description="Jump to views, switch appearance, or run offline sync."
      data-testid="quick-actions-sheet"
    >
      <div className="space-y-4">
        <div className="surface-card divide-y divide-[var(--border-hairline)] overflow-hidden">
          <${TouchRow}
            icon=${theme === 'dark' ? 'moon' : 'sun'}
            iconTone="primary"
            title="Dark Mode"
            subtitle=${theme === 'dark' ? 'Deep slate theme active' : 'Cool pearl theme active'}
            trailing=${html`
              <${Switch}
                checked=${theme === 'dark'}
                onCheckedChange=${(/** @type {boolean} */ checked) => {
                  themeCtrl.setTheme(checked ? 'dark' : 'light');
                  toastCtrl.info(checked ? 'Dark mode enabled' : 'Light mode enabled');
                }}
                ariaLabel="Toggle dark mode"
              />
            `}
          />

          <div className="p-3.5 space-y-2.5">
            <div className="flex items-center justify-between px-0.5">
              <span className="flex items-center gap-1.5 text-xs font-semibold text-[var(--text-primary)]">
                <${Icon} name="layers" size=${14} className="text-[var(--color-primary)]" />
                <span>Surface Theme</span>
              </span>
              <span className="text-xs text-[var(--text-muted)]">${activeStyleOption.label}</span>
            </div>
            <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Surface theme">
              ${THEME_STYLE_OPTIONS.map((option) => {
                const selected = activeStyle === option.id;
                return html`
                  <button
                    key=${option.id}
                    type="button"
                    role="radio"
                    aria-checked=${selected}
                    data-testid=${`sheet-theme-style-${option.id}`}
                    onClick=${() => {
                      themeCtrl.setStyle(option.id);
                      toastCtrl.info(`${option.label} theme enabled`);
                    }}
                    className=${`flex min-h-[48px] cursor-pointer items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-xs font-semibold leading-tight touch-manipulation transition-transform duration-150 active:scale-[0.98] ${
                      selected
                        ? 'liquid-glass-control ring-2 ring-[var(--color-primary)]/75 text-[var(--text-primary)]'
                        : 'liquid-glass-well text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <span className="line-clamp-2">${option.label}</span>
                    ${selected &&
                    html`<${Icon} name="check-circle" size=${15} className="shrink-0 text-[var(--color-primary)]" />`}
                  </button>
                `;
              })}
            </div>
          </div>

          <${TouchRow}
            icon="sync"
            iconTone=${notesState.pendingSyncCount > 0 ? 'warning' : 'success'}
            title="Sync Offline Queue"
            subtitle=${notesState.pendingSyncCount > 0
              ? `${notesState.pendingSyncCount} change(s) queued`
              : 'All local changes synced'}
            showChevron=${true}
            onClick=${() =>
              runAndClose(() => {
                void notesCtrl.flushSyncQueue();
                toastCtrl.info('Sync check triggered');
              })}
          />

          <${TouchRow}
            icon="database"
            iconTone="default"
            title="Reload Server Config"
            subtitle="Fetch fresh settings from /app-config"
            showChevron=${true}
            onClick=${() =>
              runAndClose(() => {
                void configCtrl.load(true);
                toastCtrl.success('Runtime configuration reloaded');
              })}
          />
        </div>

        <div className="surface-card divide-y divide-[var(--border-hairline)] overflow-hidden">
          <${TouchRow}
            icon="notes"
            iconTone="primary"
            title="Open Offline Notes"
            subtitle="Create, filter, and edit local notes"
            showChevron=${true}
            onClick=${() => runAndClose(() => router.navigate('/notes'))}
          />
          <${TouchRow}
            icon="lab"
            iconTone="default"
            title="Open PWA Diagnostics Lab"
            subtitle="Inspect caches, IndexedDB, and health probe"
            showChevron=${true}
            onClick=${() => runAndClose(() => router.navigate('/offline-lab'))}
          />
          ${auth.isAuthenticated
            ? html`
                <${TouchRow}
                  icon="logout"
                  iconTone="danger"
                  title="Sign Out"
                  subtitle=${auth.user?.email || 'Active account'}
                  showChevron=${true}
                  onClick=${() =>
                    runAndClose(() => {
                      void authCtrl.logout();
                      toastCtrl.info('Signed out');
                    })}
                />
              `
            : html`
                <${TouchRow}
                  icon="login"
                  iconTone="primary"
                  title="Sign In or Register"
                  subtitle="Enable cross-device note synchronization"
                  showChevron=${true}
                  onClick=${() => runAndClose(() => router.navigate('/login'))}
                />
              `}
        </div>
      </div>
    </${BottomSheet}>
  `;
}
