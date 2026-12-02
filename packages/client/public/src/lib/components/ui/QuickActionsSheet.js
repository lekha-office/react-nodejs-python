// @ts-check
import { html } from '../../html.js';
import { router } from '../../router.js';
import { themeCtrl } from '../../controllers/ThemeCtrl.js';
import { notesCtrl } from '../../controllers/NotesCtrl.js';
import { configCtrl } from '../../controllers/ConfigCtrl.js';
import { authCtrl } from '../../controllers/AuthCtrl.js';
import { toastCtrl } from '../../controllers/ToastCtrl.js';
import { useStore } from '../../store.js';
import { BottomSheet } from './BottomSheet.js';
import { TouchRow } from './TouchRow.js';
import { Switch } from './Switch.js';

/**
 * Touch-native Quick Actions Bottom Sheet replacing desktop keyboard command palettes.
 * Every action is a generous 62px+ thumb-friendly tap row.
 * @param {{ open: boolean; onClose: () => void }} props
 */
export function QuickActionsSheet({ open, onClose }) {
  const theme = useStore(themeCtrl);
  const glassPreset = useStore(themeCtrl.presetStore);
  const auth = useStore(authCtrl);
  const notesState = useStore(notesCtrl);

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
            subtitle=${theme === 'dark' ? 'Currently using dark theme' : 'Currently using light theme'}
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

          <${TouchRow}
            icon="sliders"
            iconTone="primary"
            title="Glass Theme"
            subtitle=${glassPreset === 'glassmorphism-3d' ? 'Glassmorphism 3D (tap for flat)' : 'Glassmorphism (tap for 3D)'}
            showChevron=${true}
            onClick=${() => {
              themeCtrl.togglePreset();
              toastCtrl.info(`${themeCtrl.presetLabel} theme enabled`);
            }}
          />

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
