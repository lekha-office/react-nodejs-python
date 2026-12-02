// @ts-check
import { useState } from 'react';
import { html } from '../lib/html.js';
import { useStore } from '../lib/store.js';
import { router } from '../lib/router.js';
import { GLASS_THEME_PRESETS, themeCtrl } from '../lib/controllers/ThemeCtrl.js';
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

export function SettingsPage() {
  const theme = useStore(themeCtrl);
  const glassPreset = useStore(themeCtrl.presetStore);
  const auth = useStore(authCtrl);
  const cfg = useStore(configCtrl);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const [cleared, setCleared] = useState(false);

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
        <h1 className="font-display text-2xl font-bold tracking-tight text-[var(--text-primary)]">
          Settings
        </h1>
        <p className="text-sm text-[var(--text-muted)] mt-1">
          Appearance preferences, local IndexedDB storage controls, and account session.
        </p>
      </div>

      <!-- Appearance: Large Tactile Switch + Touch Visual Theme Cards -->
      <${Card}>
        <${CardHeader}>
          <${CardTitle}>Appearance</${CardTitle}>
          <${CardDescription}>
            Synchronizes semantic CSS tokens with Tailwind dark utilities across the app.
          </${CardDescription}>
        </${CardHeader}>

        <div className="border-b border-[var(--border-hairline)]">
          <${TouchRow}
            icon=${theme === 'dark' ? 'moon' : 'sun'}
            iconTone="primary"
            title="Dark Mode"
            subtitle=${
              theme === 'dark'
                ? `Dark ${themeCtrl.presetLabel}`
                : `Light ${themeCtrl.presetLabel}`
            }
            trailing=${html`
              <${Switch}
                checked=${theme === 'dark'}
                onCheckedChange=${(/** @type {boolean} */ checked) => {
                  themeCtrl.setTheme(checked ? 'dark' : 'light');
                  toastCtrl.info(checked ? 'Dark mode enabled' : 'Light mode enabled');
                }}
                ariaLabel="Toggle dark mode"
                data-testid="theme-switch"
              />
            `}
          />
        </div>

        <${CardContent} className="space-y-5">
          <!-- Selectable Multi-Theme Glass Style -->
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-semibold text-[var(--text-primary)]">
                Glass Theme
              </span>
              <span className="text-xs text-[var(--text-muted)]">
                9-patch WebP surface style
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5" role="radiogroup" aria-label="Glass Theme">
              ${GLASS_THEME_PRESETS.map((option) => {
                const active = glassPreset === option.id;
                const is3d = option.is3d;
                const is135 = option.angle === '135deg';
                const testIdMap = {
                  'glassmorphism-3d': 'glass-theme-3d-btn',
                  glassmorphism: 'glass-theme-flat-btn',
                  'glassmorphism-135-3d': 'glass-theme-135-3d-btn',
                  'glassmorphism-135': 'glass-theme-135-btn',
                };
                const testId = testIdMap[option.id];

                let cardPreviewClass = '';
                if (is135) {
                  if (is3d) {
                    cardPreviewClass =
                      theme === 'dark'
                        ? 'border-white/30 bg-[linear-gradient(135deg,rgba(255,255,255,0.20)_0%,rgba(15,23,42,0.75)_45%,rgba(56,189,248,0.22)_100%)] shadow-[6px_10px_22px_-6px_rgba(0,0,0,0.78),inset_1.5px_1.5px_0_rgba(255,255,255,0.36)]'
                        : 'border-white bg-[linear-gradient(135deg,rgba(255,255,255,0.98)_0%,rgba(255,255,255,0.72)_48%,rgba(186,230,253,0.78)_100%)] shadow-[6px_10px_22px_-6px_rgba(15,23,42,0.24),inset_1.5px_1.5px_0_rgba(255,255,255,1)]';
                  } else {
                    cardPreviewClass =
                      theme === 'dark'
                        ? 'border-white/15 bg-[linear-gradient(135deg,rgba(255,255,255,0.09)_0%,rgba(15,23,42,0.80)_52%,rgba(56,189,248,0.10)_100%)] shadow-[3px_4px_9px_-3px_rgba(0,0,0,0.48),inset_1px_1px_0_rgba(255,255,255,0.14)]'
                        : 'border-white/75 bg-[linear-gradient(135deg,rgba(255,255,255,0.92)_0%,rgba(255,255,255,0.76)_55%,rgba(224,242,254,0.84)_100%)] shadow-[3px_4px_9px_-3px_rgba(15,23,42,0.11),inset_1px_1px_0_rgba(255,255,255,0.55)]';
                  }
                } else if (is3d) {
                  cardPreviewClass =
                    theme === 'dark'
                      ? 'border-white/30 bg-gradient-to-b from-white/15 via-slate-900/75 to-sky-900/35 shadow-[0_10px_22px_-6px_rgba(0,0,0,0.75),inset_0_1.5px_0_rgba(255,255,255,0.34)]'
                      : 'border-white bg-gradient-to-b from-white/95 via-white/75 to-sky-100/80 shadow-[0_10px_22px_-6px_rgba(15,23,42,0.22),inset_0_1.5px_0_rgba(255,255,255,1)]';
                } else {
                  cardPreviewClass =
                    theme === 'dark'
                      ? 'border-white/15 bg-slate-900/78 shadow-[0_3px_8px_-3px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.12)]'
                      : 'border-white/70 bg-white/80 shadow-[0_3px_8px_-3px_rgba(15,23,42,0.10),inset_0_1px_0_rgba(255,255,255,0.5)]';
                }

                return html`
                  <button
                    key=${option.id}
                    type="button"
                    role="radio"
                    aria-checked=${active}
                    data-testid=${testId}
                    onClick=${() => {
                      themeCtrl.setPreset(option.id);
                      toastCtrl.info(`${option.label} theme enabled`);
                    }}
                    className=${`glass-btn text-left rounded-2xl border-2 p-4 cursor-pointer min-h-[48px] ${
                      active
                        ? 'border-[var(--color-primary)] bg-[var(--color-primary-soft)]/50'
                        : 'border-[var(--border-hairline)] bg-[var(--bg-subtle)] hover:border-[var(--border-strong)]'
                    }`}
                  >
                    <!-- Visual lighting & depth schematic (Top-Down vs 135° Diagonal, 3D vs Flat) -->
                    <div
                      className=${`rounded-xl border p-3 mb-3 ${
                        theme === 'dark'
                          ? 'border-white/15 bg-gradient-to-br from-slate-950 via-sky-950/70 to-indigo-950'
                          : 'border-white/80 bg-gradient-to-br from-sky-100 via-slate-100 to-indigo-100'
                      }`}
                      aria-hidden="true"
                    >
                      <div className=${`rounded-xl p-2.5 space-y-1.5 border ${cardPreviewClass}`}>
                        <div
                          className=${`w-2/3 h-2 rounded-full ${
                            theme === 'dark' ? 'bg-slate-100' : 'bg-slate-800'
                          }`}
                        ></div>
                        <div
                          className=${`w-full h-1.5 rounded-full ${
                            theme === 'dark' ? 'bg-slate-600' : 'bg-slate-300'
                          }`}
                        ></div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 min-h-[24px]">
                      <span className="text-sm font-semibold text-[var(--text-primary)]">
                        ${option.label}
                      </span>
                      ${active &&
                      html`<span className="text-xs font-semibold text-[var(--color-primary)]">Active</span>`}
                    </div>
                    <p className="text-xs text-[var(--text-muted)] mt-1 leading-snug">
                      ${option.description}
                    </p>
                  </button>
                `;
              })}
            </div>
          </div>

          <!-- Light / Dark Color Mode -->
          <div className="space-y-2.5 pt-2 border-t border-[var(--border-hairline)]">
            <span className="block text-sm font-semibold text-[var(--text-primary)]">
              Color Mode
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <button
              type="button"
              onClick=${() => {
                themeCtrl.setTheme('light');
                toastCtrl.info('Light mode enabled');
              }}
              data-testid="theme-light-btn"
              className=${`glass-btn text-left rounded-2xl border-2 p-4 cursor-pointer ${
                theme === 'light'
                  ? 'border-[var(--color-primary)] bg-[var(--color-primary-soft)]/50'
                  : 'border-[var(--border-hairline)] bg-[var(--bg-subtle)] hover:border-[var(--border-strong)]'
              }`}
            >
              <!-- Mini Daylight Liquid Glass Schematic -->
              <div className="rounded-xl border border-white/80 bg-gradient-to-br from-sky-100 via-slate-100 to-indigo-100 p-3 mb-3 space-y-2 shadow-inner" aria-hidden="true">
                <div className="flex items-center gap-2">
                  <div className="w-6 h-2 rounded-full bg-slate-900"></div>
                  <div className="w-12 h-2 rounded-full bg-slate-400/60"></div>
                </div>
                <div className="rounded-xl border border-white/90 bg-white/85 p-2 space-y-1.5 shadow-sm">
                  <div className="w-2/3 h-2 rounded-full bg-slate-800"></div>
                  <div className="w-full h-1.5 rounded-full bg-slate-300"></div>
                </div>
              </div>
              <div className="flex items-center justify-between min-h-[24px]">
                <span className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
                  <${Icon} name="sun" size=${16} />
                  <span>Light Glass</span>
                </span>
                ${theme === 'light' &&
                html`<span className="text-xs font-semibold text-[var(--color-primary)]">Active</span>`}
              </div>
            </button>

            <button
              type="button"
              onClick=${() => {
                themeCtrl.setTheme('dark');
                toastCtrl.info('Dark mode enabled');
              }}
              data-testid="theme-dark-btn"
              className=${`glass-btn text-left rounded-2xl border-2 p-4 cursor-pointer ${
                theme === 'dark'
                  ? 'border-[var(--color-primary)] bg-[var(--color-primary-soft)]/50'
                  : 'border-[var(--border-hairline)] bg-[var(--bg-subtle)] hover:border-[var(--border-strong)]'
              }`}
            >
              <!-- Mini Obsidian Liquid Glass Schematic -->
              <div className="rounded-xl border border-white/15 bg-gradient-to-br from-slate-950 via-sky-950/70 to-indigo-950 p-3 mb-3 space-y-2 shadow-inner" aria-hidden="true">
                <div className="flex items-center gap-2">
                  <div className="w-6 h-2 rounded-full bg-slate-100"></div>
                  <div className="w-12 h-2 rounded-full bg-slate-600"></div>
                </div>
                <div className="rounded-xl border border-white/15 bg-slate-900/85 p-2 space-y-1.5 shadow-sm">
                  <div className="w-2/3 h-2 rounded-full bg-slate-200"></div>
                  <div className="w-full h-1.5 rounded-full bg-slate-700"></div>
                </div>
              </div>
              <div className="flex items-center justify-between min-h-[24px]">
                <span className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
                  <${Icon} name="moon" size=${16} />
                  <span>Dark Glass</span>
                </span>
                ${theme === 'dark' &&
                html`<span className="text-xs font-semibold text-[var(--color-primary)]">Active</span>`}
              </div>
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
    </div>
  `;
}
