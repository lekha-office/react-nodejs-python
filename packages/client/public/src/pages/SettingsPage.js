// @ts-check
import { useState } from 'react';
import { html } from '../lib/html.js';
import { useStore } from '../lib/store.js';
import { router } from '../lib/router.js';
import { THEME_STYLE_OPTIONS, themeCtrl } from '../lib/controllers/ThemeCtrl.js';
import { authCtrl } from '../lib/controllers/AuthCtrl.js';
import { configCtrl } from '../lib/controllers/ConfigCtrl.js';
import { notesCtrl } from '../lib/controllers/NotesCtrl.js';
import { toastCtrl } from '../lib/controllers/ToastCtrl.js';
import { clientDb } from '../lib/db/clientDb.js';
import { downloadService } from '../lib/services/downloadService.js';
import { Icon } from '../lib/components/Icon.js';
import { Button } from '../lib/components/ui/Button.js';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '../lib/components/ui/Card.js';
import { Switch } from '../lib/components/ui/Switch.js';
import { BottomSheet } from '../lib/components/ui/BottomSheet.js';
import { DataTable } from '../lib/components/ui/DataTable.js';
import { TouchRow } from '../lib/components/ui/TouchRow.js';

/** @type {Record<import('../lib/controllers/ThemeCtrl.js').ThemeStyle, string>} */
const SWATCH_CLASS = {
  'glass-3d': 'theme-swatch-3d',
  'glass-flat': 'theme-swatch-flat',
  'glass-135-3d': 'theme-swatch-135-3d',
  'glass-135-flat': 'theme-swatch-135-flat',
};

export function SettingsPage() {
  const theme = useStore(themeCtrl);
  const activeStyle = useStore(themeCtrl.styleStore);
  const auth = useStore(authCtrl);
  const cfg = useStore(configCtrl);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const [themeDialogOpen, setThemeDialogOpen] = useState(false);
  const [cleared, setCleared] = useState(false);

  const activeStyleOption =
    THEME_STYLE_OPTIONS.find((opt) => opt.id === activeStyle) || THEME_STYLE_OPTIONS[0];

  async function exportNotes() {
    const notes = await clientDb.notes.toArray();
    const blob = new Blob([JSON.stringify(notes, null, 2)], { type: 'application/json' });
    await downloadService.download(blob, 'offline-notes-backup.json');
    toastCtrl.success('Backup exported', `${notes.length} note(s) written to JSON.`);
  }

  async function confirmClearLocalData() {
    await clientDb.notes.clear();
    await clientDb.syncQueue.clear();
    await clientDb.cacheEntries.clear();
    await notesCtrl.loadNotes();
    setCleared(true);
    setConfirmClearOpen(false);
    toastCtrl.warning('Local IndexedDB cleared');
  }

  /** @type {import('../lib/components/ui/DataTable.js').KeyValueRow[]} */
  const sessionRows = [
    {
      label: 'Signed In Account',
      value: auth.user ? `${auth.user.displayName} (${auth.user.email})` : 'Local Guest',
    },
    { label: 'Role', value: auth.user ? auth.user.role : 'guest', mono: true },
    { label: 'App Version', value: `v${cfg.config.version}`, mono: true },
    { label: 'Environment', value: cfg.config.appEnv, mono: true },
  ];

  return html`
    <div className="space-y-5 max-w-3xl mx-auto">
      <div className="pb-4 border-b border-[var(--border-color)]">
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[var(--text-primary)]">
          Settings
        </h1>
        <p className="text-sm text-[var(--text-muted)] mt-1">
          Customize surface themes, light or dark mode, offline storage, and your active session.
        </p>
      </div>

      <!-- Appearance: Surface Themes + Light / Dark Mode + Theme Settings Dialog -->
      <${Card}>
        <${CardHeader} className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1 min-w-0">
            <div className="flex items-center gap-2 text-[var(--text-primary)]">
              <${Icon} name="palette" size=${18} className="shrink-0 text-[var(--color-primary)]" />
              <${CardTitle}>Appearance</${CardTitle}>
            </div>
            <${CardDescription}>
              Active theme:${' '}
              <span className="font-semibold text-[var(--text-primary)]">
                ${activeStyleOption.label}
              </span>
              ${` (${theme === 'dark' ? 'Dark' : 'Light'}).`}
            </${CardDescription}>
          </div>
          <${Button}
            variant="outline"
            size="md"
            onClick=${() => setThemeDialogOpen(true)}
            data-testid="open-theme-settings-dialog"
          >
            <${Icon} name="sliders" size=${15} />
            <span>Theme Settings</span>
          </${Button}>
        </${CardHeader}>

        <${CardContent} className="space-y-5">
          <!-- Surface Theme Selector (4 Liquid Glass & Glassmorphism 9-Patch Presets) -->
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold tracking-wide text-[var(--text-muted)]">
                <${Icon} name="layers" size=${14} />
                <span>Surface Theme</span>
              </div>
              <span className="text-xs text-[var(--text-muted)]">
                Static 9-patch WebP
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3" role="radiogroup" aria-label="Surface theme">
              ${THEME_STYLE_OPTIONS.map((option) => {
                const selected = activeStyle === option.id;
                const swatchClass = SWATCH_CLASS[option.id];
                return html`
                  <button
                    key=${option.id}
                    type="button"
                    role="radio"
                    aria-checked=${selected}
                    data-testid=${`theme-style-${option.id}`}
                    onClick=${() => {
                      themeCtrl.setStyle(option.id);
                      toastCtrl.info(`${option.label} theme enabled`);
                    }}
                    className=${`flex min-h-[84px] cursor-pointer items-center justify-between gap-3 rounded-2xl p-4 text-left touch-manipulation transition-[transform,box-shadow,border-color] duration-150 active:scale-[0.985] ${
                      selected
                        ? 'liquid-glass-control ring-2 ring-[var(--color-primary)]/75 text-[var(--text-primary)]'
                        : 'liquid-glass-well text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <span
                        className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-xl overflow-hidden liquid-ambient-swatch p-1.5"
                        aria-hidden="true"
                      >
                        <span className=${`block h-full w-full rounded-lg ${swatchClass}`}></span>
                      </span>
                      <div className="min-w-0">
                        <p className="font-display text-sm font-semibold text-[var(--text-primary)]">
                          ${option.label}
                        </p>
                        <p className="text-xs text-[var(--text-muted)] leading-snug mt-0.5">
                          ${option.description}
                        </p>
                      </div>
                    </div>
                    ${selected &&
                    html`<${Icon} name="check-circle" size=${20} className="shrink-0 text-[var(--color-primary)]" />`}
                  </button>
                `;
              })}
            </div>
          </div>

          <!-- Color Mode Selector -->
          <div className="space-y-3 pt-4 border-t border-[var(--border-hairline)]">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold tracking-wide text-[var(--text-muted)]">
                Color Mode
              </span>
              <div className="flex items-center gap-2 shrink-0">
                <span className="text-xs font-medium text-[var(--text-muted)]">Dark Mode</span>
                <${Switch}
                  checked=${theme === 'dark'}
                  onCheckedChange=${(/** @type {boolean} */ checked) => {
                    themeCtrl.setTheme(checked ? 'dark' : 'light');
                    toastCtrl.info(checked ? 'Dark mode enabled' : 'Light mode enabled');
                  }}
                  ariaLabel="Toggle dark mode"
                  data-testid="theme-switch"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick=${() => {
                  themeCtrl.setTheme('light');
                  toastCtrl.info('Light mode enabled');
                }}
                data-testid="theme-light-btn"
                className=${`flex min-h-[76px] cursor-pointer items-center justify-between rounded-2xl p-4 text-left touch-manipulation transition-[transform,box-shadow] duration-150 active:scale-[0.985] ${
                  theme === 'light'
                    ? 'liquid-glass-control ring-2 ring-[var(--color-primary)]/75 text-[var(--text-primary)]'
                    : 'liquid-glass-well text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                <div className="flex items-center gap-3.5">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl liquid-glass-control text-[var(--text-primary)]">
                    <${Icon} name="sun" size=${19} />
                  </span>
                  <div>
                    <p className="font-display text-sm font-semibold text-[var(--text-primary)]">
                      Light Mode
                    </p>
                    <p className="text-xs text-[var(--text-muted)]">
                      Refractive cool-pearl atmosphere
                    </p>
                  </div>
                </div>
                ${theme === 'light' &&
                html`<${Icon} name="check-circle" size=${20} className="shrink-0 text-[var(--color-primary)]" />`}
              </button>

              <button
                type="button"
                onClick=${() => {
                  themeCtrl.setTheme('dark');
                  toastCtrl.info('Dark mode enabled');
                }}
                data-testid="theme-dark-btn"
                className=${`flex min-h-[76px] cursor-pointer items-center justify-between rounded-2xl p-4 text-left touch-manipulation transition-[transform,box-shadow] duration-150 active:scale-[0.985] ${
                  theme === 'dark'
                    ? 'liquid-glass-control ring-2 ring-[var(--color-primary)]/75 text-[var(--text-primary)]'
                    : 'liquid-glass-well text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                <div className="flex items-center gap-3.5">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl liquid-glass-control text-[var(--text-primary)]">
                    <${Icon} name="moon" size=${19} />
                  </span>
                  <div>
                    <p className="font-display text-sm font-semibold text-[var(--text-primary)]">
                      Dark Mode
                    </p>
                    <p className="text-xs text-[var(--text-muted)]">
                      Deep slate frosted glass depth
                    </p>
                  </div>
                </div>
                ${theme === 'dark' &&
                html`<${Icon} name="check-circle" size=${20} className="shrink-0 text-[var(--color-primary)]" />`}
              </button>
            </div>
          </div>
        </${CardContent}>
      </${Card}>

      <!-- Offline Storage Touch List -->
      <${Card}>
        <${CardHeader}>
          <${CardTitle}>Local Offline Storage</${CardTitle}>
          <${CardDescription}>
            Export your IndexedDB notes or clear local browser tables.
          </${CardDescription}>
        </${CardHeader}>
        <div className="divide-y divide-[var(--border-hairline)]">
          <${TouchRow}
            icon="download"
            iconTone="primary"
            title="Export Notes (JSON)"
            subtitle="Download all locally stored notes as a portable backup file"
            showChevron=${true}
            onClick=${() => void exportNotes()}
          />
          <${TouchRow}
            icon="trash"
            iconTone="danger"
            title="Clear Local IndexedDB Data"
            subtitle="Remove cached notes and queued mutations from this browser"
            showChevron=${true}
            onClick=${() => setConfirmClearOpen(true)}
          />
        </div>
        ${cleared &&
        html`
          <div className="px-5 py-3 border-t border-[var(--border-hairline)]">
            <p
              role="status"
              data-message-type="info"
              className="text-xs font-semibold text-[var(--color-success)]"
            >
              Local IndexedDB stores cleared.
            </p>
          </div>
        `}
      </${Card}>

      <!-- Session & Runtime Info -->
      <${Card}>
        <${CardHeader} className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <${CardTitle}>Session & Runtime</${CardTitle}>
            <${CardDescription}>Current account identity and server release metadata</${CardDescription}>
          </div>
          ${auth.isAuthenticated
            ? html`
                <${Button}
                  variant="outline"
                  size="md"
                  onClick=${async () => {
                    await authCtrl.logout();
                    toastCtrl.info('Signed out');
                  }}
                >
                  <${Icon} name="logout" size=${16} />
                  <span>Sign Out</span>
                </${Button}>
              `
            : html`
                <${Button} variant="primary" size="md" onClick=${() => router.navigate('/login')}>
                  <${Icon} name="login" size=${16} />
                  <span>Sign In</span>
                </${Button}>
              `}
        </${CardHeader}>
        <${CardContent} className="py-2">
          <${DataTable} rows=${sessionRows} ariaLabel="Session and runtime details" />
        </${CardContent}>
      </${Card}>

      <!-- Touch BottomSheet Confirmation for Local Data Wipe -->
      <${BottomSheet}
        open=${confirmClearOpen}
        onClose=${() => setConfirmClearOpen(false)}
        title="Clear local IndexedDB data?"
        description="This permanently removes locally cached notes and any unsynced mutations from this device."
        data-testid="confirm-clear-sheet"
        footer=${html`
          <div className="grid grid-cols-2 gap-3">
            <${Button}
              variant="outline"
              size="lg"
              className="w-full"
              onClick=${() => setConfirmClearOpen(false)}
            >
              Cancel
            </${Button}>
            <${Button}
              variant="destructive"
              size="lg"
              className="w-full"
              onClick=${() => void confirmClearLocalData()}
            >
              Clear Data
            </${Button}>
          </div>
        `}
      >
        <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
          Your server-side account notes remain intact if you have already signed in and synced them. Unsynced offline edits on this browser will be erased.
        </p>
      </${BottomSheet}>

      <!-- Theme Settings Dialog (Selectable Multi-Theme + Color Mode) -->
      <${BottomSheet}
        open=${themeDialogOpen}
        onClose=${() => setThemeDialogOpen(false)}
        title="Theme Settings"
        description="Choose a glass surface style and color mode. Changes apply immediately and persist on this device."
        data-testid="theme-settings-dialog"
        footer=${html`
          <${Button}
            variant="primary"
            size="lg"
            className="w-full"
            onClick=${() => setThemeDialogOpen(false)}
          >
            Done
          </${Button}>
        `}
      >
        <div className="space-y-4">
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold tracking-wide text-[var(--text-muted)]">
                Surface Theme
              </span>
              <span className="text-xs font-medium text-[var(--text-primary)]">
                ${activeStyleOption.label}
              </span>
            </div>
            <div className="grid grid-cols-1 gap-3" role="radiogroup" aria-label="Dialog surface theme">
              ${THEME_STYLE_OPTIONS.map((option) => {
                const selected = activeStyle === option.id;
                const swatchClass = SWATCH_CLASS[option.id];
                return html`
                  <button
                    key=${option.id}
                    type="button"
                    role="radio"
                    aria-checked=${selected}
                    data-testid=${`dialog-theme-style-${option.id}`}
                    onClick=${() => {
                      themeCtrl.setStyle(option.id);
                      toastCtrl.info(`${option.label} theme enabled`);
                    }}
                    className=${`flex min-h-[92px] w-full cursor-pointer items-center justify-between gap-3.5 rounded-2xl p-3.5 text-left touch-manipulation transition-[transform,box-shadow] duration-150 active:scale-[0.985] ${
                      selected
                        ? 'liquid-glass-control ring-2 ring-[var(--color-primary)]/75 text-[var(--text-primary)]'
                        : 'liquid-glass-well text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div
                        className="flex h-14 w-16 shrink-0 items-center justify-center rounded-xl overflow-hidden liquid-ambient-swatch p-2"
                        aria-hidden="true"
                      >
                        <div className=${`flex h-full w-full flex-col justify-center gap-1 rounded-lg px-2 ${swatchClass}`}>
                          <span className="h-1.5 w-6 rounded-full bg-[var(--color-primary)]"></span>
                          <span className="h-1 w-8 rounded-full bg-[var(--text-primary)]/30"></span>
                        </div>
                      </div>
                      <div className="min-w-0 space-y-0.5">
                        <p className="font-display text-sm font-semibold text-[var(--text-primary)]">
                          ${option.label}
                        </p>
                        <p className="text-xs text-[var(--text-muted)] leading-snug">
                          ${option.description}
                        </p>
                      </div>
                    </div>
                    ${selected &&
                    html`<${Icon} name="check-circle" size=${20} className="shrink-0 text-[var(--color-primary)]" />`}
                  </button>
                `;
              })}
            </div>
          </div>

          <div className="border-t border-[var(--border-hairline)] pt-4">
            <div className="flex min-h-[56px] items-center justify-between rounded-2xl liquid-glass-well px-4">
              <div className="space-y-0.5">
                <p className="text-sm font-medium text-[var(--text-primary)]">Dark Mode</p>
                <p className="text-xs text-[var(--text-muted)]">
                  ${theme === 'dark' ? 'Deep slate canvas active' : 'Cool pearl canvas active'}
                </p>
              </div>
              <${Switch}
                checked=${theme === 'dark'}
                ariaLabel="Toggle dark mode in theme settings"
                onCheckedChange=${(/** @type {boolean} */ checked) => {
                  themeCtrl.setTheme(checked ? 'dark' : 'light');
                  toastCtrl.info(checked ? 'Dark mode enabled' : 'Light mode enabled');
                }}
              />
            </div>
          </div>
        </div>
      </${BottomSheet}>
    </div>
  `;
}
